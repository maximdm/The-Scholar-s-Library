import { describe, expect, it } from "vitest";
import { implementedScenarios } from "@/lib/campaign/registry";
import { generateFinale, hintForFinale, isFinaleSolved } from "@/lib/puzzles";
import {
  generateLightsOut,
  isLightsOutSolved,
  lightsOutHint,
  lightsOutSolution,
  toggleLightsOut,
} from "@/lib/puzzles/lights-out";
import {
  MATCHSTICK_BANK,
  generateMatchstick,
  isMatchstickSolved,
  matchstickHint,
} from "@/lib/puzzles/matchstick";
import {
  generateSudoku,
  isSudokuSolved,
  setSudokuValue,
  solveSudoku,
  sudokuHint,
} from "@/lib/puzzles/sudoku";

describe("sudoku", () => {
  const puzzle = generateSudoku(42, { clues: 40 });

  it("is deterministic for a seed", () => {
    expect(generateSudoku(42, { clues: 40 })).toEqual(puzzle);
  });

  it("has exactly one solution", () => {
    expect(solveSudoku(puzzle.givens, 2).count).toBe(1);
  });

  it("starts unsolved with givens matching the solution", () => {
    expect(isSudokuSolved(puzzle)).toBe(false);
    puzzle.givens.forEach((value, index) => {
      if (value !== 0) expect(value).toBe(puzzle.solution[index]);
    });
  });

  it("ignores edits to given cells", () => {
    const index = puzzle.givens.findIndex((value) => value !== 0);
    expect(setSudokuValue(puzzle, index, 0)).toBe(puzzle);
  });

  it("fills a correct cell on hint", () => {
    const next = sudokuHint(puzzle);
    expect(next).not.toBeNull();
    expect(next!.hintsUsed).toBe(1);
    expect(next!.values).not.toEqual(puzzle.values);
  });
});

describe("lights out", () => {
  const puzzle = generateLightsOut(7);

  it("is deterministic for a seed", () => {
    expect(generateLightsOut(7)).toEqual(puzzle);
  });

  it("starts unsolved and the chase solution clears it", () => {
    expect(isLightsOutSolved(puzzle)).toBe(false);
    const solution = lightsOutSolution(puzzle);
    expect(solution).not.toBeNull();
    let state = puzzle;
    for (const index of solution!) state = toggleLightsOut(state, index);
    expect(isLightsOutSolved(state)).toBe(true);
  });

  it("returns a hint press", () => {
    const next = lightsOutHint(puzzle);
    expect(next).not.toBeNull();
    expect(next!.hintsUsed).toBe(1);
  });
});

describe("matchstick bank", () => {
  for (const equation of MATCHSTICK_BANK) {
    it(`${equation} starts false and has a solving move`, () => {
      const state = generateMatchstick(0, { puzzleId: equation });
      expect(isMatchstickSolved(state)).toBe(false);
      const hint = matchstickHint(state);
      expect(hint, `no solution for ${equation}`).not.toBeNull();
      expect(isMatchstickSolved(hint!)).toBe(true);
      expect(hint!.hintsUsed).toBe(1);
    });
  }
});

describe("finale generation", () => {
  it("gives every implemented scenario a fresh, unsolved finale", () => {
    for (const scenario of implementedScenarios) {
      expect(scenario.finale, scenario.id).toBeDefined();
      const puzzle = generateFinale(scenario.finale!, scenario.id);
      expect(isFinaleSolved(puzzle), scenario.id).toBe(false);
      expect(generateFinale(scenario.finale!, scenario.id), scenario.id).toEqual(puzzle);
      expect(hintForFinale(puzzle), scenario.id).not.toBeNull();
    }
  });
});
