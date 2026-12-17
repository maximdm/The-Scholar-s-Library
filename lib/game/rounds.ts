import { computeScore, LADDER_BONUS_PER_CLUE } from "./scoring";
import type { GameAction, GameState, RoundView } from "./types";

export const DEFAULT_TIME_PER_ROUND_MS = 20_000;

export function createInitialState(rounds: RoundView[], hintTokens = 3): GameState {
  return {
    rounds,
    currentIndex: 0,
    phase: rounds.length === 0 ? "finished" : "answering",
    score: 0,
    streak: 0,
    bestStreak: 0,
    hintTokens,
    hintUsedOnRound: false,
    fiftyUsedOnRound: false,
    clueUsedOnRound: false,
    hintRemovedOptions: [],
    revealedHintClues: [],
    selectedIndex: null,
    results: [],
  };
}

/**
 * Idempotent reducer: an action for a roundId that is not the active round is ignored,
 * and answering twice in the same round has no further effect (ADR-0006).
 */
export function gameReducer(state: GameState, action: GameAction): GameState {
  if (action.type === "RESTART") return createInitialState(action.rounds, action.hintTokens);

  const round = state.rounds[state.currentIndex];
  if (!round || round.roundId !== action.roundId) return state;
  if (state.phase === "finished") return state;

  switch (action.type) {
    case "USE_HINT": {
      // 50/50: eliminate two wrong options.
      if (state.phase !== "answering" || state.fiftyUsedOnRound || state.hintTokens <= 0) return state;
      const wrong = round.options
        .map((_, index) => index)
        .filter((index) => index !== round.correctIndex)
        .slice(0, 2);
      return {
        ...state,
        hintUsedOnRound: true,
        fiftyUsedOnRound: true,
        hintTokens: state.hintTokens - 1,
        hintRemovedOptions: wrong,
      };
    }

    case "USE_CLUE": {
      // Real hint: reveal one true fact about the answer.
      if (state.phase !== "answering" || state.clueUsedOnRound || state.hintTokens <= 0) return state;
      if (!round.hint) return state;
      return {
        ...state,
        hintUsedOnRound: true,
        clueUsedOnRound: true,
        hintTokens: state.hintTokens - 1,
        revealedHintClues: [...state.revealedHintClues, round.hint],
      };
    }

    case "ANSWER": {
      if (state.phase !== "answering") return state;
      if (state.hintRemovedOptions.includes(action.optionIndex)) return state;
      const correct = action.optionIndex === round.correctIndex;
      // Clue-ladder bonus: points for each clue the player did not need.
      const revealedClues = action.revealedClues ?? round.clues?.length ?? 0;
      const ladderBonus = round.clues
        ? Math.max(0, round.clues.length - revealedClues) * LADDER_BONUS_PER_CLUE
        : 0;
      const points = computeScore({
        correct,
        elapsedMs: action.elapsedMs,
        timePerRoundMs: DEFAULT_TIME_PER_ROUND_MS,
        streakBefore: state.streak,
        hintUsed: state.hintUsedOnRound,
        ladderBonus,
      });
      const streak = correct ? state.streak + 1 : 0;
      return {
        ...state,
        phase: "revealed",
        selectedIndex: action.optionIndex,
        score: state.score + points,
        streak,
        bestStreak: Math.max(state.bestStreak, streak),
        results: [
          ...state.results,
          {
            roundId: round.roundId,
            correct,
            answered: true,
            chosenIndex: action.optionIndex,
            points,
            elapsedMs: action.elapsedMs,
            hintUsed: state.hintUsedOnRound,
          },
        ],
      };
    }

    case "SKIP":
    case "ROUND_TIMEOUT": {
      if (state.phase !== "answering") return state;
      return {
        ...state,
        phase: "revealed",
        selectedIndex: null,
        streak: 0,
        results: [
          ...state.results,
          {
            roundId: round.roundId,
            correct: false,
            answered: action.type === "ROUND_TIMEOUT" ? false : true,
            chosenIndex: null,
            points: 0,
            elapsedMs: DEFAULT_TIME_PER_ROUND_MS,
            hintUsed: state.hintUsedOnRound,
          },
        ],
      };
    }

    case "NEXT": {
      if (state.phase !== "revealed") return state;
      const nextIndex = state.currentIndex + 1;
      if (nextIndex >= state.rounds.length) return { ...state, phase: "finished" };
      return {
        ...state,
        currentIndex: nextIndex,
        phase: "answering",
        selectedIndex: null,
        hintUsedOnRound: false,
        fiftyUsedOnRound: false,
        clueUsedOnRound: false,
        hintRemovedOptions: [],
        revealedHintClues: [],
      };
    }

    default:
      return state;
  }
}
