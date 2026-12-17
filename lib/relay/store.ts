import { createServerSupabase, hasServerSupabaseConfig } from "@/lib/supabase/server";
import type { RelayEvent } from "@/lib/realtime/contract";
import type { RoomState } from "./engine";

export interface RelayStore {
  get(code: string): Promise<RoomState | null>;
  set(code: string, state: RoomState): Promise<void>;
  events(code: string): Promise<RelayEvent[]>;
  mode: "memory" | "supabase";
}

declare global {
  // eslint-disable-next-line no-var
  var __scholarsLibraryRelay: Map<string, { state: RoomState; events: RelayEvent[] }> | undefined;
}

function memory(): Map<string, { state: RoomState; events: RelayEvent[] }> {
  if (!globalThis.__scholarsLibraryRelay) globalThis.__scholarsLibraryRelay = new Map();
  return globalThis.__scholarsLibraryRelay;
}

const memoryStore: RelayStore = {
  mode: "memory",
  async get(code) {
    return memory().get(code)?.state ?? null;
  },
  async set(code, state) {
    const entry = memory().get(code) ?? { state, events: [] };
    memory().set(code, { ...entry, state });
  },
  async events(code) {
    return memory().get(code)?.events ?? [];
  },
};

/**
 * Phase 1 production store: the whole RoomState lives in `public.relay_room_state`
 * (jsonb), written only by the secret-key client. Events are delivered through
 * Realtime Broadcast + Replay, so `events()` is empty here — the client uses replay.
 */
const supabaseStore: RelayStore = {
  mode: "supabase",
  async get(code) {
    const client = createServerSupabase();
    if (!client) return null;
    const { data } = await client.from("relay_room_state").select("state").eq("code", code).maybeSingle();
    return (data?.state as RoomState | undefined) ?? null;
  },
  async set(code, state) {
    const client = createServerSupabase();
    if (!client) return;
    await client.from("relay_room_state").upsert({
      code,
      state,
      updated_at: new Date(state.updatedAt).toISOString(),
    });
  },
  async events() {
    return [];
  },
};

export function getRelayStore(): RelayStore {
  return hasServerSupabaseConfig() ? supabaseStore : memoryStore;
}

/** Record locally generated events so the polling fallback can replay them. */
export async function recordLocalEvents(code: string, events: RelayEvent[]): Promise<void> {
  if (getRelayStore().mode !== "memory") return;
  const entry = memory().get(code);
  if (entry) entry.events = [...entry.events, ...events];
}
