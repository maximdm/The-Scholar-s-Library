import { NextResponse } from "next/server";
import { applyCommand } from "@/lib/relay/engine";
import { getRelayStore, recordLocalEvents } from "@/lib/relay/store";
import { broadcastRelayEvents } from "@/lib/realtime/broadcast";
import { relayPassages } from "@/content/passages/verse-relay";
import { RelayCommandSchema } from "@/lib/realtime/contract";
import { recordMembership } from "@/lib/relay/membership";

export const runtime = "nodejs";

/** The single server-authoritative command endpoint. Clients never write state directly. */
export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const normalised = code.toUpperCase();

  const parsed = RelayCommandSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid command", details: parsed.error.flatten() }, { status: 400 });
  }

  const store = getRelayStore();
  const state = await store.get(normalised);
  if (!state) return NextResponse.json({ error: "Room not found" }, { status: 404 });

  const now = Date.now();
  const result = applyCommand(state, parsed.data, {
    now,
    serverAt: new Date(now).toISOString(),
    passages: relayPassages,
  });
  if (result.error) return NextResponse.json({ error: result.error }, { status: 400 });

  await store.set(normalised, result.state);
  if (parsed.data.type === "join") {
    const player = result.state.players.find((p) => p.id === parsed.data.playerId);
    if (player) {
      await recordMembership({
        code: normalised,
        authUserId: parsed.data.authUserId,
        guestId: player.id,
        seat: player.seat,
      });
    }
  }
  await recordLocalEvents(normalised, result.events);
  const broadcast = await broadcastRelayEvents(result.state.topic, result.events);

  return NextResponse.json({ state: result.state, events: result.events, mode: store.mode, broadcast });
}
