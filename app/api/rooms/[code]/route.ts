import { NextResponse } from "next/server";
import { getRelayStore } from "@/lib/relay/store";
import { hydrateEventsFromState } from "@/lib/realtime/hydrate";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const normalised = code.toUpperCase();
  const store = getRelayStore();
  const state = await store.get(normalised);
  if (!state) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  const stored = await store.events(normalised);
  // Supabase mode has no local event log; rebuild a renderable log from authoritative state.
  const events = stored.length > 0 ? stored : hydrateEventsFromState(state);
  return NextResponse.json({ state, events, mode: store.mode });
}
