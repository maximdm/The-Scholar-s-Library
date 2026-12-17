import { describe, expect, it } from "vitest";
import { hydrateEventsFromState } from "@/lib/realtime/hydrate";
import { broadcastRelayEvents } from "@/lib/realtime/broadcast";
import { replayRelayEvents } from "@/lib/realtime/reducer";
import { applyCommand, createRoom } from "@/lib/relay/engine";
import { relayPassages } from "@/content/passages/verse-relay";

const T0 = 1_700_000_000_000;
const ctx = { now: T0, serverAt: new Date(T0).toISOString(), passages: relayPassages };

function playingRoom() {
  let { state } = createRoom({ code: "ABC123", host: { id: "p1", name: "Host", avatar: "Owl" }, seed: 1, ctx });
  state = applyCommand(state, { type: "join", playerId: "p2", name: "Two", avatar: "Quill" }, ctx).state;
  state = applyCommand(state, { type: "ready", playerId: "p1", ready: true }, ctx).state;
  state = applyCommand(state, { type: "ready", playerId: "p2", ready: true }, ctx).state;
  return applyCommand(state, { type: "start", playerId: "p1" }, ctx).state;
}

describe("state hydration", () => {
  it("rebuilds a renderable event log for a playing room", () => {
    const events = hydrateEventsFromState(playingRoom());
    expect(events[0].type).toBe("lobby:update");
    expect(events.some((e) => e.type === "round:start")).toBe(true);
    expect(new Set(events.map((e) => e.eventId)).size).toBe(events.length);
    const view = replayRelayEvents("ABC123", events);
    expect(view.players).toHaveLength(2);
    expect(view.status).toBe("playing");
    expect(view.round?.options).toHaveLength(5);
    expect(view.round?.playerId).toBe("p1");
  });

  it("produces valid events for a waiting room", () => {
    const { state } = createRoom({ code: "ABC123", host: { id: "p1", name: "Host", avatar: "Owl" }, seed: 1, ctx });
    const events = hydrateEventsFromState(state);
    expect(events).toHaveLength(1);
    expect(replayRelayEvents("ABC123", events).players).toHaveLength(1);
  });
});

describe("broadcast is best-effort", () => {
  it("never throws and reports local mode without Supabase config", async () => {
    const result = await broadcastRelayEvents("room:ABC123", []);
    expect(result.mode).toBe("local");
    expect(result.errors).toEqual([]);
  });
});
