/**
 * ADR-0020: pure matchstick-equation helpers.
 *
 * Each digit is a seven-segment glyph (a=0 … g=6). A move lifts one lit match
 * and places it on an empty slot anywhere in the equation. Operators are fixed.
 * The bank is hand-authored; every entry must be false initially and solvable.
 */

export interface MatchstickPosition {
  digit: number;
  segment: number;
}

export interface MatchstickState {
  /** Bank equation this puzzle started from. */
  id: string;
  digits: boolean[][];
  operators: ("+" | "-" | "=")[];
  selected: MatchstickPosition | null;
  moves: number;
  hintsUsed: number;
}

export const DIGIT_SEGMENTS: Record<string, number[]> = {
  "0": [0, 1, 2, 3, 4, 5],
  "1": [1, 2],
  "2": [0, 1, 3, 4, 6],
  "3": [0, 1, 2, 3, 6],
  "4": [1, 2, 5, 6],
  "5": [0, 2, 3, 5, 6],
  "6": [0, 2, 3, 4, 5, 6],
  "7": [0, 1, 2],
  "8": [0, 1, 2, 3, 4, 5, 6],
  "9": [0, 1, 2, 3, 5, 6],
};

const SEGMENTS = 7;

function segmentKey(segments: number[]): string {
  return [...segments].sort((a, b) => a - b).join(",");
}

const DIGIT_BY_SEGMENTS = new Map<string, string>(
  Object.entries(DIGIT_SEGMENTS).map(([digit, segments]) => [segmentKey(segments), digit]),
);

/**
 * Hand-authored false equations. Regenerate/prune with the puzzle tests: each
 * entry must be unsolved at the start and must have at least one solving move.
 */
export const MATCHSTICK_BANK = [
  "2+3=4",
  "6+4=4",
  "1+8=6",
  "5+5=8",
  "9-4=3",
  "6-1=3",
  "3+2=4",
  "5+3=6",
  "6+2=9",
  "7+3=9",
  "8-6=3",
  "9-3=7",
  "4+6=3",
  "2+8=6",
  "3+5=6",
] as const;

const OPERATORS = new Set(["+", "-", "="]);

function parseEquation(equation: string): {
  digits: string[];
  operators: ("+" | "-" | "=")[];
} {
  const digits: string[] = [];
  const operators: ("+" | "-" | "=")[] = [];
  for (const char of equation) {
    if (OPERATORS.has(char)) operators.push(char as "+" | "-" | "=");
    else digits.push(char);
  }
  return { digits, operators };
}

function glyphFor(digit: string): boolean[] {
  const segments = DIGIT_SEGMENTS[digit];
  if (!segments) throw new Error(`unknown matchstick digit ${digit}`);
  const glyph = Array<boolean>(SEGMENTS).fill(false);
  for (const segment of segments) glyph[segment] = true;
  return glyph;
}

export function matchstickFromEquation(equation: string): MatchstickState {
  const { digits, operators } = parseEquation(equation);
  return {
    id: equation,
    digits: digits.map(glyphFor),
    operators,
    selected: null,
    moves: 0,
    hintsUsed: 0,
  };
}

export function generateMatchstick(
  seed: number,
  config?: { puzzleId?: string },
): MatchstickState {
  const bank = config?.puzzleId
    ? MATCHSTICK_BANK.filter((entry) => entry === config.puzzleId)
    : MATCHSTICK_BANK;
  const pool = bank.length > 0 ? bank : MATCHSTICK_BANK;
  return matchstickFromEquation(pool[Math.abs(seed) % pool.length]);
}

function glyphToDigit(glyph: boolean[]): string | null {
  const segments = glyph.flatMap((lit, index) => (lit ? [index] : []));
  return DIGIT_BY_SEGMENTS.get(segmentKey(segments)) ?? null;
}

export function matchstickEquation(state: MatchstickState): string | null {
  const digits = state.digits.map(glyphToDigit);
  if (digits.some((digit) => digit === null)) return null;
  let equation = "";
  for (let index = 0; index < digits.length; index += 1) {
    equation += digits[index];
    if (index < state.operators.length) equation += state.operators[index];
  }
  return equation;
}

function evaluateSide(side: string): number | null {
  if (!/^\d+(?:[+-]\d+)*$/.test(side)) return null;
  const tokens = side.match(/\d+|[+-]/g);
  if (!tokens) return null;
  let total = Number(tokens[0]);
  for (let index = 1; index < tokens.length; index += 2) {
    const value = Number(tokens[index + 1]);
    total += tokens[index] === "+" ? value : -value;
  }
  return total;
}

export function isMatchstickSolved(state: MatchstickState): boolean {
  const equation = matchstickEquation(state);
  if (!equation) return false;
  const parts = equation.split("=");
  if (parts.length !== 2) return false;
  const left = evaluateSide(parts[0]);
  const right = evaluateSide(parts[1]);
  return left !== null && right !== null && left === right;
}

export function matchstickMove(
  state: MatchstickState,
  from: MatchstickPosition,
  to: MatchstickPosition,
): MatchstickState {
  if (from.digit === to.digit && from.segment === to.segment) return state;
  if (!state.digits[from.digit]?.[from.segment]) return state;
  if (state.digits[to.digit]?.[to.segment]) return state;
  const digits = state.digits.map((glyph) => [...glyph]);
  digits[from.digit][from.segment] = false;
  digits[to.digit][to.segment] = true;
  return { ...state, digits, selected: null, moves: state.moves + 1 };
}

/** Select a lit match, or place the selected one on an empty slot. */
export function selectMatchstick(
  state: MatchstickState,
  position: MatchstickPosition,
): MatchstickState {
  const lit = state.digits[position.digit]?.[position.segment];
  if (state.selected) {
    const same = state.selected.digit === position.digit && state.selected.segment === position.segment;
    if (same) return { ...state, selected: null };
    if (!lit) return matchstickMove(state, state.selected, position);
  }
  if (!lit) return state;
  return { ...state, selected: position };
}

export function matchstickHint(state: MatchstickState): MatchstickState | null {
  for (let fromDigit = 0; fromDigit < state.digits.length; fromDigit += 1) {
    for (let fromSegment = 0; fromSegment < SEGMENTS; fromSegment += 1) {
      if (!state.digits[fromDigit][fromSegment]) continue;
      for (let toDigit = 0; toDigit < state.digits.length; toDigit += 1) {
        for (let toSegment = 0; toSegment < SEGMENTS; toSegment += 1) {
          if (state.digits[toDigit][toSegment]) continue;
          const next = matchstickMove(
            state,
            { digit: fromDigit, segment: fromSegment },
            { digit: toDigit, segment: toSegment },
          );
          if (isMatchstickSolved(next)) return { ...next, hintsUsed: state.hintsUsed + 1 };
        }
      }
    }
  }
  return null;
}
