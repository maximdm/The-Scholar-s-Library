import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createRoom } from "@/lib/relay/engine";
import { getRelayStore, recordLocalEvents } from "@/lib/relay/store";
import { broadcastRelayEvents } from "@/lib/realtime/broadcast";
import { relayPassages } from "@/content/passages/verse-relay";
import { CODE_LENGTH } from "@/lib/realtime/contract";
import { recordMembership } from "@/lib/relay/membership";

export const runtime = "nodejs";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateCode(): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return code;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const host = {
    id: typeof body.playerId === "string" && body.playerId ? body.playerId : randomUUID(),
    name: typeof body.name === "string" && body.name.trim() ? body.name.trim().slice(0, 24) : "Host",
    avatar: typeof body.avatar === "string" && body.avatar ? body.avatar.slice(0, 24) : "Owl",
  };

  const now = Date.now();
  const ctx = { now, serverAt: new Date(now).toISOString(), passages: relayPassages };
  const store = getRelayStore();

  let code = generateCode();
  for (let attempt = 0; attempt < 5 && (await store.get(code)); attempt++) code = generateCode();
  if (await store.get(code)) {
    return NextResponse.json({ error: "Could not allocate a room code" }, { status: 503 });
  }

  const { state, events } = createRoom({ code, host, seed: Math.floor(Math.random() * 1000), ctx });
  await store.set(code, state);
  await recordMembership({
    code,
    authUserId: typeof body.authUserId === "string" ? body.authUserId : undefined,
    guestId: host.id,
    seat: 1,
  });
  await recordLocalEvents(code, events);
  const broadcast = await broadcastRelayEvents(state.topic, events);

  return NextResponse.json({ code, state, events, mode: store.mode, broadcast }, { status: 201 });
}
