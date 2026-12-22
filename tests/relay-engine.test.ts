import { describe, expect, it } from "vitest";
import { applyCommand, createRoom, resolveBotTurns } from "@/lib/relay/engine";
import type { EngineContext, RoomState } from "@/lib/relay/engine";
import { relayPassages } from "@/content/passages/verse-relay";
import type { RelayCommand } from "@/lib/realtime/contract";

const ctx = (now: number): EngineContext => ({
  now,
  serverAt: new Date(now).toISOString(),
  passages: relayPassages,
});

const shortCtx = (now: number): EngineContext => ({
  now,
  serverAt: new Date(now).toISOString(),
  passages: [relayPassages.find((passage) => passage.lines.length >= 3)!],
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
  for (const player of state.players) {
    next = run(next, { type: "ready", playerId: player.id, ready: true }).state;
  }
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
    expect(state.players.map((player) => player.seat)).toEqual([1, 2, 3, 4]);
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
    expect(run(state, { type: "start", playerId: "p1" }).error).toMatch(/ready/);
    const started = startMatch(state);
    expect(started.status).toBe("playing");
    expect(started.rounds).toHaveLength(1);
    expect(started.passage).not.toBeNull();
  });
});

describe("turn-based play", () => {
  it("opens with the host's turn and five unique cards", () => {
    let { state } = setup();
    state = startMatch(seatFour(state));
    const turn = state.rounds[0];
    expect(turn.playerId).toBe("p1");
    expect(turn.options).toHaveLength(5);
    expect(new Set(turn.options).size).toBe(5);
    expect(turn.options[turn.correctIndex]).toBe(state.passage!.lines[1]);
  });

  it("fits a verse on a correct answer and passes the turn", () => {
    let { state } = setup();
    state = startMatch(seatFour(state));
    const turn = state.rounds[0];
    const result = run(state, {
      type: "answer",
      playerId: "p1",
      roundId: turn.id,
      optionIndex: turn.correctIndex,
    });
    expect(result.state.players.find((player) => player.id === "p1")!.fits).toBe(1);
    expect(result.state.lineIndex).toBe(2);
    expect(result.state.rounds.at(-1)!.playerId).toBe("p2");
    expect(result.events.some((event) => event.type === "round:reveal")).toBe(true);
  });

  it("passes the turn without revealing the line after a miss", () => {
    let { state } = setup();
    state = startMatch(seatFour(state));
    const turn = state.rounds[0];
    const result = run(state, {
      type: "answer",
      playerId: "p1",
      roundId: turn.id,
      optionIndex: (turn.correctIndex + 1) % 5,
    });
    expect(result.state.lineIndex).toBe(1);
    expect(result.state.players.find((player) => player.id === "p1")!.fits).toBe(0);
    expect(result.state.rounds.at(-1)!.playerId).toBe("p2");
    expect(result.events.some((event) => event.type === "round:reveal")).toBe(false);
  });

  it("reveals and advances when every player has missed", () => {
    let { state } = setup();
    state = startMatch(seatFour(state));
    const line = state.lineIndex;
    for (const id of ["p1", "p2", "p3", "p4"]) {
      const turn = state.rounds[state.currentRoundIndex];
      state = run(state, {
        type: "answer",
        playerId: id,
        roundId: turn.id,
        optionIndex: (turn.correctIndex + 1) % 5,
      }).state;
    }
    expect(state.lineIndex).toBe(line + 1);
    expect(state.missedThisLine).toEqual([]);
  });

  it("rejects answers out of turn", () => {
    let { state } = setup();
    state = startMatch(seatFour(state));
    const turn = state.rounds[0];
    expect(
      run(state, { type: "answer", playerId: "p2", roundId: turn.id, optionIndex: 0 }).error,
    ).toMatch(/turn/i);
  });

  it("uses the server clock for receivedAt and ignores client-supplied timing", () => {
    let { state } = setup();
    state = startMatch(seatFour(state));
    const turn = state.rounds[0];
    const malicious = {
      type: "answer",
      playerId: "p1",
      roundId: turn.id,
      optionIndex: 0,
      receivedAt: 0,
      score: 9999,
    };
    const result = applyCommand(state, malicious as RelayCommand, ctx(T0 + 1234));
    const answer = result.state.rounds[0].answers[0];
    expect(answer.receivedAt).toBe(T0 + 1234);
    expect(answer).not.toHaveProperty("score");
  });

  it("ends when the passage is exhausted and supports rematch", () => {
    let { state } = setup();
    state = startMatch(seatFour(state));
    let final = state;
    while (final.status === "playing") {
      const turn = final.rounds[final.currentRoundIndex];
      final = applyCommand(final, { type: "reveal", playerId: "p1", roundId: turn.id }, shortCtx(T0)).state;
    }
    expect(final.status).toBe("finished");
    const reset = run(final, { type: "rematch", playerId: "p1" });
    expect(reset.state.status).toBe("waiting");
    expect(reset.state.players.every((player) => player.fits === 0 && !player.ready)).toBe(true);
    expect(reset.state.seed).toBe(state.seed + 1);
    expect(reset.events.some((event) => event.type === "match:reset")).toBe(true);
  });

  it("never deals future passage lines as distractors", () => {
    let { state } = setup();
    state = startMatch(seatFour(state));
    const seen: Array<(typeof state.rounds)[number]> = [];
    let current = state;
    while (current.status === "playing") {
      const turn = current.rounds[current.currentRoundIndex];
      seen.push(turn);
      current = applyCommand(current, { type: "reveal", playerId: "p1", roundId: turn.id }, shortCtx(T0)).state;
    }
    expect(seen.length).toBe(state.passage!.lines.length - 1);
    for (const round of seen) {
      const past = new Set(state.passage!.lines.slice(0, round.index));
      const future = state.passage!.lines.slice(round.index + 1);
      for (const option of round.options) {
        if (option === round.options[round.correctIndex] || past.has(option)) continue;
        expect(future).not.toContain(option);
      }
    }
  });
});

describe("bot scholars", () => {
  function withBot() {
    let { state } = setup();
    state = run(state, { type: "addBot", playerId: "p1" }).state;
    state = run(state, { type: "ready", playerId: "p1", ready: true }).state;
    return run(state, { type: "start", playerId: "p1" }).state;
  }

  it("only the host can seat a bot, only while waiting", () => {
    let { state } = setup();
    state = run(state, { type: "join", playerId: "p2", name: "Two", avatar: "Quill" }).state;
    expect(state.players).toHaveLength(2);
    expect(run(state, { type: "addBot", playerId: "p2" }).error).toMatch(/host/i);
    const seated = run(state, { type: "addBot", playerId: "p1" });
    expect(seated.state.players).toHaveLength(3);
    expect(seated.state.players[2].id).toBe("bot-3");
    expect(seated.state.players[2].ready).toBe(true);
    const started = withBot();
    expect(run(started, { type: "addBot", playerId: "p1" }).error).toMatch(/not accepting/i);
  });

  it("a bot lets one human start a match", () => {
    const state = withBot();
    expect(state.status).toBe("playing");
    expect(state.players.map((player) => player.id)).toEqual(["p1", "bot-2"]);
  });

  it("drains bot turns inside the same request, deterministically", () => {
    const state = withBot();
    // Host goes first: a correct pick passes the turn to the bot.
    const turn = state.rounds[0];
    const answered = applyCommand(state, {
      type: "answer",
      playerId: "p1",
      roundId: turn.id,
      optionIndex: turn.correctIndex,
    }, ctx(T0 + 100));
    expect(answered.state.rounds.at(-1)!.playerId).toBe("bot-2");

    const resolved = resolveBotTurns(answered.state, ctx(T0 + 200));
    // The bot's turn was consumed within this call: play is back on a human or the line moved.
    expect(resolved.state.rounds.at(-1)!.playerId).toBe("p1");
    expect(resolved.events.length).toBeGreaterThan(0);
    // Deterministic: the same state and clock produce the same bot move.
    const again = resolveBotTurns(answered.state, ctx(T0 + 200));
    expect(again.state).toEqual(resolved.state);
  });

  it("is a no-op while the turn belongs to a human", () => {
    const state = withBot();
    const resolved = resolveBotTurns(state, ctx(T0));
    expect(resolved.state).toBe(state);
    expect(resolved.events).toHaveLength(0);
  });

  it("bots never resolve to an infinite loop and can finish a match", () => {
    let state = withBot();
    let guard = 0;
    while (state.status === "playing" && guard < 100) {
      const turn = state.rounds[state.currentRoundIndex];
      if (turn.playerId === "p1") {
        const picked = applyCommand(state, {
          type: "answer",
          playerId: "p1",
          roundId: turn.id,
          optionIndex: turn.correctIndex,
        }, shortCtx(T0 + guard));
        state = resolveBotTurns(picked.state, shortCtx(T0 + guard)).state;
      } else {
        state = resolveBotTurns(state, shortCtx(T0 + guard)).state;
      }
      guard += 1;
    }
    expect(state.status).toBe("finished");
    expect(state.players.map((player) => player.fits).reduce((sum, fits) => sum + fits, 0)).toBe(
      state.passage!.lines.length - 1,
    );
  });
});
