import { createServerSupabase, hasServerSupabaseConfig } from "@/lib/supabase/server";
import type { RelayEvent } from "./contract";

/**
 * ADR-0017 / Realtime Replay GA (2026-12-11): the server publishes events with
 * `httpSend` (no persistent WebSocket connection) and `persist` so a client that
 * reconnects can replay them. Private channel + RLS on realtime.messages required.
 *
 * BEST-EFFORT by design: publishing is an optimisation over the authoritative
 * Route Handler state. A delivery failure (e.g. "Missing messages partition" before
 * any client has subscribed and created today's realtime.messages partition) must
 * never fail a command or room creation — clients hydrate from GET /api/rooms/[code].
 */
export async function broadcastRelayEvents(
  topic: string,
  events: RelayEvent[],
): Promise<{ mode: "local" | "supabase"; delivered: number; errors: string[] }> {
  const client = createServerSupabase();
  if (!client || !hasServerSupabaseConfig()) return { mode: "local", delivered: 0, errors: [] };

  const channel = client.channel(topic, { config: { private: true } });
  let delivered = 0;
  const errors: string[] = [];
  for (const event of events) {
    try {
      const result = await channel.httpSend(event.type, event, { persist: { ttl: 3600 } });
      if (result?.success !== false) delivered++;
      else errors.push(`${event.type}: ${result?.error ?? "not accepted"}`);
    } catch (error) {
      errors.push(`${event.type}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  try {
    await client.removeChannel(channel);
  } catch {
    /* best effort */
  }
  return { mode: "supabase", delivered, errors };
}
