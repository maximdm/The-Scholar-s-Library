import { describe, expect, it } from "vitest";
import { createInitialState, gameReducer } from "@/lib/game/rounds";
import { starsFor } from "@/lib/game/types";
import type { RoundView } from "@/lib/game/types";

const rounds: RoundView[] = [
  { roundId: "r1", index: 0, total: 2, quoteId: "q1", text: "A", options: ["Thales", "Heraclitus", "Pythagoras", "Aristotle"], correctIndex: 0 },
  { roundId: "r2", index: 1, total: 2, quoteId: "q2", text: "B", options: ["Thales", "Heraclitus", "Pythagoras", "Aristotle"], correctIndex: 3 },
];

describe("game reducer", () => {
  it("starts on round 1 with hint tokens", () => {
    const state = createInitialState(rounds, 3);
    expect(state.phase).toBe("answering");
    expect(state.currentIndex).toBe(0);
    expect(state.hintTokens).toBe(3);
  });

  it("scores a correct answer and advances", () => {
    let state = createInitialState(rounds, 3);
    state = gameReducer(state, { type: "ANSWER", roundId: "r1", optionIndex: 0, elapsedMs: 0 });
    expect(state.phase).toBe("revealed");
    expect(state.score).toBe(160);
    expect(state.streak).toBe(1);
    state = gameReducer(state, { type: "NEXT", roundId: "r1" });
    expect(state.currentIndex).toBe(1);
    expect(state.phase).toBe("answering");
  });

  it("rewards an early guess on a clue-ladder round", () => {
    const ladder: RoundView = { ...rounds[0], roundId: "r9", clues: ["a", "b", "c"] };
    let state = createInitialState([ladder], 3);
    state = gameReducer(state, { type: "ANSWER", roundId: "r9", optionIndex: 0, elapsedMs: 0, revealedClues: 1 });
    expect(state.score).toBe(210); // 100 base + 60 speed + 50 ladder
  });

  it("is idempotent for repeated answers", () => {
    let state = createInitialState(rounds, 3);
    state = gameReducer(state, { type: "ANSWER", roundId: "r1", optionIndex: 0, elapsedMs: 0 });
    const once = state.score;
    state = gameReducer(state, { type: "ANSWER", roundId: "r1", optionIndex: 0, elapsedMs: 0 });
    expect(state.score).toBe(once);
    expect(state.results).toHaveLength(1);
  });

  it("ignores actions for a stale roundId", () => {
    const state = createInitialState(rounds, 3);
    expect(gameReducer(state, { type: "USE_HINT", roundId: "r2" })).toBe(state);
  });

  it("50/50 removes two wrong options and costs a token", () => {
    let state = createInitialState(rounds, 3);
    state = gameReducer(state, { type: "USE_HINT", roundId: "r1" });
    expect(state.hintTokens).toBe(2);
    expect(state.fiftyUsedOnRound).toBe(true);
    expect(state.hintRemovedOptions).toHaveLength(2);
    expect(state.hintRemovedOptions).not.toContain(0);
    const blocked = gameReducer(state, { type: "ANSWER", roundId: "r1", optionIndex: state.hintRemovedOptions[0], elapsedMs: 0 });
    expect(blocked.phase).toBe("answering");
  });

  it("does not repeat the 50/50 in one round", () => {
    let state = createInitialState(rounds, 3);
    state = gameReducer(state, { type: "USE_HINT", roundId: "r1" });
    expect(gameReducer(state, { type: "USE_HINT", roundId: "r1" })).toBe(state);
  });

  it("real hint reveals a true fact and costs a token", () => {
    const hinted: RoundView = { ...rounds[0], hint: "Lived: c. 624–546 BCE" };
    let state = createInitialState([hinted], 3);
    state = gameReducer(state, { type: "USE_CLUE", roundId: "r1" });
    expect(state.hintTokens).toBe(2);
    expect(state.clueUsedOnRound).toBe(true);
    expect(state.revealedHintClues).toEqual(["Lived: c. 624–546 BCE"]);
    expect(gameReducer(state, { type: "USE_CLUE", roundId: "r1" })).toBe(state);
  });

  it("real hint is unavailable when the round has none", () => {
    const state = createInitialState(rounds, 3);
    expect(gameReducer(state, { type: "USE_CLUE", roundId: "r1" })).toBe(state);
  });

  it("clears hint state on the next round", () => {
    let state = createInitialState([{ ...rounds[0], hint: "School: Stoicism" }, rounds[1]], 3);
    state = gameReducer(state, { type: "USE_CLUE", roundId: "r1" });
    state = gameReducer(state, { type: "SKIP", roundId: "r1" });
    state = gameReducer(state, { type: "NEXT", roundId: "r1" });
    expect(state.revealedHintClues).toEqual([]);
    expect(state.clueUsedOnRound).toBe(false);
  });

  it("timeout breaks the streak and reveals", () => {
    let state = createInitialState(rounds, 3);
    state = { ...state, streak: 3 };
    state = gameReducer(state, { type: "ROUND_TIMEOUT", roundId: "r1" });
    expect(state.phase).toBe("revealed");
    expect(state.streak).toBe(0);
    expect(state.results[0].answered).toBe(false);
  });

  it("finishes after the last round", () => {
    let state = createInitialState(rounds, 3);
    state = gameReducer(state, { type: "SKIP", roundId: "r1" });
    state = gameReducer(state, { type: "NEXT", roundId: "r1" });
    state = gameReducer(state, { type: "SKIP", roundId: "r2" });
    state = gameReducer(state, { type: "NEXT", roundId: "r2" });
    expect(state.phase).toBe("finished");
  });
});

describe("starsFor", () => {
  it("thresholds at 35/60/85 percent of max", () => {
    expect(starsFor(0, rounds)).toBe(0);
    expect(starsFor(500, rounds)).toBe(3);
  });
});
