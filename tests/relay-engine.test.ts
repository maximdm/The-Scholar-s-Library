import { describe, expect, it } from "vitest";
import { applyCommand, buildRounds, createRoom } from "@/lib/relay/engine";
import type { EngineContext, RoomState } from "@/lib/relay/engine";
import { relayPassages } from "@/content/passages/verse-relay";
import type { RelayCommand } from "@/lib/realtime/contract";

const ctx = (now: number): EngineContext => ({
  now,
  serverAt: new Date(now).toISOString(),
  passages: relayPassages,
});

const T0 = 1_700_000_000_000;

function setup() {
  const { state, events } = createRoom({
    code: "ABC123",
    host: { id: "p1", name: "Host", avatar: "Owl" },
    seed: 1,
    ctx: ctx(T0),
  });
  return { state, events };
}

function run(state: RoomState, command: RelayCommand, now = T0) {
  return applyCommand(state, command, ctx(now));
}

function seatFour(state: RoomState): RoomState {
  let next = state;
  for (const [id, name] of [["p2", "Two"], ["p3", "Three"], ["p4", "Four"]]) {
    next = run(next, { type: "join", playerId: id, name, avatar: "Quill" }).state;
  }
  return next;
}

function startMatch(state: RoomState): RoomState {
  let next = state;
  for (const p of state.players) next = run(next, { type: "ready", playerId: p.id, ready: true }).state;
  return run(next, { type: "start", playerId: "p1" }).state;
}

describe("room lifecycle", () => {
  it("creates a waiting room with a host and a lobby event", () => {
    const { state, events } = setup();
    expect(state.status).toBe("waiting");
    expect(state.players).toHaveLength(1);
    expect(state.hostId).toBe("p1");
    expect(events[0].type).toBe("lobby:update");
  });

  it("caps the room at 4 players with sequential seats", () => {
    let { state } = setup();
    state = seatFour(state);
    expect(state.players.map((p) => p.seat)).toEqual([1, 2, 3, 4]);
    const extra = run(state, { type: "join", playerId: "p5", name: "Five", avatar: "Lamp" });
    expect(extra.error).toMatch(/full/);
  });

  it("is idempotent for a repeated join", () => {
    let { state } = setup();
    state = run(state, { type: "join", playerId: "p2", name: "Two", avatar: "Quill" }).state;
    const again = run(state, { type: "join", playerId: "p2", name: "Two", avatar: "Quill" });
    expect(again.state.players).toHaveLength(2);
    expect(again.events).toHaveLength(0);
  });

  it("requires host, readiness and two players to start", () => {
    let { state } = setup();
    expect(run(state, { type: "start", playerId: "p2" }).error).toMatch(/Unknown player/);
    state = seatFour(state);
    expect(run(state, { type: "start", playerId: "p2" }).error).toMatch(/host/);
    const notReady = run(state, { type: "start", playerId: "p1" });
    expect(notReady.error).toMatch(/ready/);
    const started = startMatch(state);
    expect(started.status).toBe("playing");
    expect(started.rounds).toHaveLength(8);
  });

  it("builds deterministic rounds with four options and a valid correct index", () => {
    const rounds = buildRounds(relayPassages, 1, "ABC123", T0);
    expect(rounds).toHaveLength(8);
    expect(buildRounds(relayPassages, 1, "ABC123", T0)).toEqual(rounds);
    for (const r of rounds) {
      expect(r.options).toHaveLength(4);
      expect(new Set(r.options).size).toBe(4);
      expect(r.options[r.correctIndex]).toBe(relayPassages[r.index].lines[2]);
    }
  });
});

describe("server-authoritative answers", () => {
  it("uses the server clock for receivedAt and ignores client-supplied timing", () => {
    let { state } = setup();
    state = startMatch(seatFour(state));
    const malicious = { type: "answer", playerId: "p1", roundId: state.rounds[0].id, optionIndex: 0, receivedAt: 0, score: 9999 };
    const result = applyCommand(state, malicious as RelayCommand, ctx(T0 + 1234));
    const answer = result.state.rounds[0].answers[0];
    expect(answer.receivedAt).toBe(T0 + 1234);
    expect(answer).not.toHaveProperty("score");
    expect(result.events.some((e) => e.type === "answer:accepted")).toBe(true);
  });

  it("rejects unknown players, stale roundIds and duplicate answers", () => {
    let { state } = setup();
    state = startMatch(seatFour(state));
    const id = state.rounds[0].id;
    expect(run(state, { type: "answer", playerId: "ghost", roundId: id, optionIndex: 0 }).error).toMatch(/Unknown/);
    expect(run(state, { type: "answer", playerId: "p1", roundId: "stale", optionIndex: 0 }).error).toMatch(/not active/);
    const once = run(state, { type: "answer", playerId: "p1", roundId: id, optionIndex: 0 });
    expect(run(once.state, { type: "answer", playerId: "p1", roundId: id, optionIndex: 1 }).events).toHaveLength(0);
  });

  it("computes deltas server-side at reveal and advances the round", () => {
    let { state } = setup();
    state = startMatch(seatFour(state));
    const round = state.rounds[0];
    const correct = round.correctIndex;
    state = run(state, { type: "answer", playerId: "p1", roundId: round.id, optionIndex: correct }, T0 + 500).state;
    state = run(state, { type: "answer", playerId: "p2", roundId: round.id, optionIndex: (correct + 1) % 4 }, T0 + 800).state;
    expect(run(state, { type: "reveal", playerId: "p2", roundId: round.id }).error).toMatch(/host/);

    const result = run(state, { type: "reveal", playerId: "p1", roundId: round.id }, T0 + 1000);
    const reveal = result.events.find((e) => e.type === "round:reveal")!;
    expect(reveal.type).toBe("round:reveal");
    if (reveal.type !== "round:reveal") throw new Error("unreachable");
    const p1 = reveal.deltas.find((d) => d.playerId === "p1")!;
    const p2 = reveal.deltas.find((d) => d.playerId === "p2")!;
    expect(p1.correct).toBe(true);
    expect(p1.points).toBeGreaterThan(100);
    expect(p2.points).toBe(-30);
    expect(result.state.currentRoundIndex).toBe(1);
    expect(result.events.some((e) => e.type === "round:start")).toBe(true);
  });

  it("auto-reveals when all four players answer", () => {
    let { state } = setup();
    state = startMatch(seatFour(state));
    const round = state.rounds[0];
    let result = applyCommand(state, { type: "answer", playerId: "p1", roundId: round.id, optionIndex: round.correctIndex }, ctx(T0));
    for (const p of state.players.slice(1)) {
      result = applyCommand(result.state, { type: "answer", playerId: p.id, roundId: round.id, optionIndex: 0 }, ctx(T0));
    }
    expect(result.events.some((e) => e.type === "round:reveal")).toBe(true);
    expect(result.state.currentRoundIndex).toBe(1);
  });

  it("ends the match after the last round and supports rematch", () => {
    let { state } = setup();
    state = startMatch(seatFour(state));
    let final = state;
    while (final.status === "playing") {
      const round = final.rounds[final.currentRoundIndex];
      const result = applyCommand(final, { type: "reveal", playerId: "p1", roundId: round.id }, ctx(T0));
      final = result.state;
      if (result.events.some((e) => e.type === "match:end")) break;
    }
    expect(final.status).toBe("finished");
    expect(final.currentRoundIndex).toBe(7);
    const reset = run(final, { type: "rematch", playerId: "p1" });
    expect(reset.state.status).toBe("waiting");
    expect(reset.state.players.every((p) => p.score === 0 && !p.ready)).toBe(true);
    expect(reset.state.seed).toBe(state.seed + 1);
    expect(reset.events.some((e) => e.type === "match:reset")).toBe(true);
  });
});
