/** Scoring is pure and unit-tested; no timers, no DOM, no React (ADR-0006). */

export const BASE_POINTS = 100;
export const SPEED_BONUS_MAX = 60;
export const HINT_PENALTY = 25;
export const STREAK_CAP = 5;
/** Points kept for each clue of a clue-ladder round that was not revealed. */
export const LADDER_BONUS_PER_CLUE = 25;

/** Multiplier for the streak *before* this answer; capped at 1.5x (docs/PLAN.md §2.4). */
export function streakMultiplier(streakBefore: number): number {
  return 1 + Math.min(Math.max(streakBefore - 1, 0), STREAK_CAP) * 0.1;
}

export function speedBonus(elapsedMs: number, timePerRoundMs: number): number {
  if (timePerRoundMs <= 0) return 0;
  const remaining = Math.max(0, timePerRoundMs - Math.max(0, elapsedMs));
  return Math.round(SPEED_BONUS_MAX * (remaining / timePerRoundMs));
}

export function computeScore(input: {
  correct: boolean;
  elapsedMs: number;
  timePerRoundMs: number;
  streakBefore: number;
  hintUsed: boolean;
  /** Bonus for guessing before all ladder clues were revealed. */
  ladderBonus?: number;
}): number {
  if (!input.correct) return 0;
  const raw = BASE_POINTS + speedBonus(input.elapsedMs, input.timePerRoundMs) + (input.ladderBonus ?? 0);
  const adjusted = Math.max(0, raw - (input.hintUsed ? HINT_PENALTY : 0));
  return Math.round(adjusted * streakMultiplier(input.streakBefore));
}
