import { describe, expect, it } from "vitest";
import { applyRelayEvent, emptyRelayView, relayReducer, replayRelayEvents } from "@/lib/realtime/reducer";
import type { RelayEvent } from "@/lib/realtime/contract";

const T = "2026-12-16T12:00:00.000Z";

function event(partial: Record<string, unknown>): RelayEvent {
  return {
    type: "lobby:update",
    eventId: "e1",
    roomCode: "ABC123",
    serverAt: T,
    hostId: "p1",
    players: [{ id: "p1", name: "Host", avatar: "Owl", seat: 1, ready: true }],
    ...partial,
  } as RelayEvent;
}

const roundStart = (id: string, index: number) =>
  event({
    type: "round:start", eventId: `rs-${id}`, roundId: id, index, total: 8,
    lines: ["one", "two"], options: ["a", "b", "c", "d", "e"], playerId: "p1", startedAt: 1000,
  });

const answer = (roundId: string, playerId: string, optionIndex = 0, correct = true) =>
  event({
    type: "answer:accepted", eventId: `an-${roundId}-${playerId}`, roundId,
    playerId, optionIndex, correct, receivedAt: 1200, order: 0,
  });

const reveal = (roundId: string) =>
  event({
    type: "round:reveal", eventId: `rv-${roundId}`, roundId, correctIndex: 2,
    source: "Homer, Odyssey", deltas: [{ playerId: "p1", points: 200, correct: true }],
    leaderboard: [{ playerId: "p1", name: "Host", score: 200, streak: 1 }],
  });

describe("relay reducer", () => {
  it("replays an event log in order", () => {
    const events = [event({}), roundStart("r1", 0), answer("r1", "p1"), reveal("r1")];
    const view = replayRelayEvents("ABC123", events);
    expect(view.players).toHaveLength(1);
    expect(view.status).toBe("playing");
    expect(view.round?.correctIndex).toBe(2);
    expect(view.leaderboard[0].score).toBe(200);
  });

  it("is idempotent for a repeated eventId", () => {
    const first = applyRelayEvent(emptyRelayView("ABC123"), event({}));
    const again = applyRelayEvent(first, event({}));
    expect(again).toBe(first);
  });

  it("ignores malformed payloads", () => {
    const view = emptyRelayView("ABC123");
    expect(relayReducer(view, { nonsense: true })).toBe(view);
  });

  it("ignores a room code mismatch", () => {
    const view = emptyRelayView("ABC123");
    expect(applyRelayEvent(view, event({ roomCode: "OTHER1" }))).toBe(view);
  });

  it("ignores older round:start events delivered out of order", () => {
    let view = replayRelayEvents("ABC123", [roundStart("r2", 1)]);
    const before = view;
    view = applyRelayEvent(view, roundStart("r1", 0));
    expect(view.round?.id).toBe("r2");
    expect(view.lastRoundIndex).toBe(before.lastRoundIndex);
  });

  it("ignores answer and reveal events for a different round", () => {
    let view = replayRelayEvents("ABC123", [roundStart("r1", 0)]);
    view = applyRelayEvent(view, answer("r2", "p1"));
    expect(view.round?.answers).toHaveLength(0);
    view = applyRelayEvent(view, reveal("r2"));
    expect(view.round?.correctIndex).toBeUndefined();
  });

  it("does not duplicate an answer", () => {
    let view = replayRelayEvents("ABC123", [roundStart("r1", 0), answer("r1", "p1")]);
    const before = view;
    view = applyRelayEvent(view, answer("r1", "p1"));
    expect(view).toBe(before);
  });

  it("resets on match:reset and ends on match:end", () => {
    let view = replayRelayEvents("ABC123", [roundStart("r1", 0), reveal("r1")]);
    view = applyRelayEvent(view, event({ type: "match:end", eventId: "end", leaderboard: [] }));
    expect(view.status).toBe("finished");
    view = applyRelayEvent(view, event({ type: "match:reset", eventId: "reset" }));
    expect(view.status).toBe("waiting");
    expect(view.round).toBeNull();
    expect(view.leaderboard).toHaveLength(0);
  });
});
