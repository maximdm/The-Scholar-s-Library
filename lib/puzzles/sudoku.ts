import { createRng, shuffle, type Rng } from "@/lib/prng";

/**
 * ADR-0020: pure sudoku generator, solver and move helpers.
 * Grids are flat arrays of 81 cells; 0 means empty.
 */

export type SudokuGrid = number[];

export interface SudokuState {
  givens: SudokuGrid;
  values: SudokuGrid;
  /** Hidden from the UI; used for hints and solved detection. */
  solution: SudokuGrid;
  hintsUsed: number;
}

const SIZE = 9;
const CELLS = SIZE * SIZE;
const FULL_MASK = 0x1ff;

const PEERS: number[][] = Array.from({ length: CELLS }, () => []);

{
  for (let index = 0; index < CELLS; index += 1) {
    const row = Math.floor(index / SIZE);
    const col = index % SIZE;
    for (let other = 0; other < CELLS; other += 1) {
      if (other === index) continue;
      const otherRow = Math.floor(other / SIZE);
      const otherCol = other % SIZE;
      const sameBox =
        Math.floor(row / 3) === Math.floor(otherRow / 3) &&
        Math.floor(col / 3) === Math.floor(otherCol / 3);
      if (row === otherRow || col === otherCol || sameBox) PEERS[index].push(other);
    }
  }
}

function popcount(mask: number): number {
  let count = 0;
  let value = mask;
  while (value) {
    value &= value - 1;
    count += 1;
  }
  return count;
}

function valuesOf(mask: number): number[] {
  const values: number[] = [];
  for (let value = 1; value <= SIZE; value += 1) {
    if (mask & (1 << (value - 1))) values.push(value);
  }
  return values;
}

function candidateMask(grid: SudokuGrid, index: number): number {
  let mask = FULL_MASK;
  for (const peer of PEERS[index]) {
    if (grid[peer] !== 0) mask &= ~(1 << (grid[peer] - 1));
  }
  return mask;
}

interface SolveResult {
  count: number;
  solution?: SudokuGrid;
}

/** Counts solutions up to `limit`; MRV backtracking keeps uniqueness checks fast. */
export function solveSudoku(grid: SudokuGrid, limit = 2, rng?: Rng): SolveResult {
  const work = [...grid];
  let count = 0;
  let solution: SudokuGrid | undefined;

  function search(): void {
    if (count >= limit) return;
    let best = -1;
    let bestMask = 0;
    let bestCount = SIZE + 1;
    for (let index = 0; index < CELLS; index += 1) {
      if (work[index] !== 0) continue;
      const mask = candidateMask(work, index);
      const options = popcount(mask);
      if (options === 0) return;
      if (options < bestCount) {
        best = index;
        bestMask = mask;
        bestCount = options;
        if (options === 1) break;
      }
    }
    if (best === -1) {
      count += 1;
      solution ??= [...work];
      return;
    }
    let values = valuesOf(bestMask);
    if (rng) values = shuffle(values, rng);
    for (const value of values) {
      work[best] = value;
      search();
      work[best] = 0;
      if (count >= limit) return;
    }
  }

  search();
  return { count, solution };
}

/** Deterministic puzzle: a random full solution, then symmetric-free clue removal. */
export function generateSudoku(seed: number, config?: { clues?: number }): SudokuState {
  const rng = createRng(seed);
  const solution = solveSudoku(Array(CELLS).fill(0), 1, rng).solution!;
  const puzzle = [...solution];
  const target = Math.max(30, Math.min(45, config?.clues ?? 36));
  let clues = CELLS;

  for (const index of shuffle([...Array(CELLS).keys()], rng)) {
    if (clues <= target) break;
    const removed = puzzle[index];
    puzzle[index] = 0;
    if (solveSudoku(puzzle, 2).count === 1) clues -= 1;
    else puzzle[index] = removed;
  }

  return { givens: [...puzzle], values: [...puzzle], solution, hintsUsed: 0 };
}

export function setSudokuValue(state: SudokuState, index: number, value: number): SudokuState {
  if (index < 0 || index >= CELLS) return state;
  if (state.givens[index] !== 0) return state;
  if (value < 0 || value > SIZE) return state;
  const values = [...state.values];
  values[index] = value;
  return { ...state, values };
}

export function resetSudoku(state: SudokuState): SudokuState {
  return { ...state, values: [...state.givens] };
}

/** Indices that duplicate a value in their row, column or box. */
export function sudokuConflicts(state: SudokuState): number[] {
  const conflicts = new Set<number>();
  for (let index = 0; index < CELLS; index += 1) {
    const value = state.values[index];
    if (value === 0) continue;
    for (const peer of PEERS[index]) {
      if (state.values[peer] === value) {
        conflicts.add(index);
        conflicts.add(peer);
      }
    }
  }
  return [...conflicts].sort((a, b) => a - b);
}

export function isSudokuSolved(state: SudokuState): boolean {
  return state.values.every((value, index) => value === state.solution[index]);
}

export function sudokuHint(state: SudokuState): SudokuState | null {
  const index = state.values.findIndex((value, cell) => value !== state.solution[cell]);
  if (index === -1) return null;
  const values = [...state.values];
  values[index] = state.solution[index];
  return { ...state, values, hintsUsed: state.hintsUsed + 1 };
}
