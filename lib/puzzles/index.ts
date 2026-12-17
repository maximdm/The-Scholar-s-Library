import type { FinaleDef } from "@/lib/content/types";
import { hashSeed } from "@/lib/prng";
import {
  generateLightsOut,
  isLightsOutSolved,
  lightsOutHint,
  type LightsOutState,
} from "./lights-out";
import {
  generateMatchstick,
  isMatchstickSolved,
  matchstickHint,
  type MatchstickState,
} from "./matchstick";
import { generateSudoku, isSudokuSolved, sudokuHint, type SudokuState } from "./sudoku";

/** Result handed to the summary once the finale is solved or skipped. */
export interface FinaleOutcome {
  status: "solved" | "skipped";
  perfect: boolean;
  hintsUsed: number;
}

/** ADR-0020: one finale per scenario, pure state plus pure helpers. */
export type FinalePuzzle =
  | { kind: "sudoku"; state: SudokuState }
  | { kind: "lights-out"; state: LightsOutState }
  | { kind: "matchstick"; state: MatchstickState };

function numberOption(
  config: Record<string, unknown> | undefined,
  key: string,
): number | undefined {
  const value = config?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export function generateFinale(def: FinaleDef, scenarioId: string): FinalePuzzle {
  const seed = hashSeed(`${scenarioId}:${def.seed ?? ""}`);
  switch (def.kind) {
    case "sudoku":
      return { kind: "sudoku", state: generateSudoku(seed, { clues: numberOption(def.config, "clues") }) };
    case "lights-out":
      return {
        kind: "lights-out",
        state: generateLightsOut(seed, {
          size: numberOption(def.config, "size"),
          toggles: numberOption(def.config, "toggles"),
        }),
      };
    case "matchstick": {
      const puzzleId = def.config?.puzzleId;
      return {
        kind: "matchstick",
        state: generateMatchstick(seed, typeof puzzleId === "string" ? { puzzleId } : undefined),
      };
    }
  }
}

export function isFinaleSolved(puzzle: FinalePuzzle): boolean {
  switch (puzzle.kind) {
    case "sudoku":
      return isSudokuSolved(puzzle.state);
    case "lights-out":
      return isLightsOutSolved(puzzle.state);
    case "matchstick":
      return isMatchstickSolved(puzzle.state);
  }
}

/** One free hint, or null when the puzzle is already solved. */
export function hintForFinale(puzzle: FinalePuzzle): FinalePuzzle | null {
  switch (puzzle.kind) {
    case "sudoku": {
      const state = sudokuHint(puzzle.state);
      return state ? { kind: "sudoku", state } : null;
    }
    case "lights-out": {
      const state = lightsOutHint(puzzle.state);
      return state ? { kind: "lights-out", state } : null;
    }
    case "matchstick": {
      const state = matchstickHint(puzzle.state);
      return state ? { kind: "matchstick", state } : null;
    }
  }
}
