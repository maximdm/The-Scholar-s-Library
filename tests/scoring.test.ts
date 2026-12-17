import { describe, expect, it } from "vitest";
import { computeScore, speedBonus, streakMultiplier } from "@/lib/game/scoring";

describe("streak multiplier", () => {
  it("starts at 1x and caps at 1.5x", () => {
    expect(streakMultiplier(0)).toBe(1);
    expect(streakMultiplier(1)).toBe(1);
    expect(streakMultiplier(2)).toBeCloseTo(1.1);
    expect(streakMultiplier(6)).toBeCloseTo(1.5);
    expect(streakMultiplier(100)).toBeCloseTo(1.5);
  });
});

describe("speed bonus", () => {
  it("is 60 at instant answer and 0 at timeout", () => {
    expect(speedBonus(0, 20_000)).toBe(60);
    expect(speedBonus(20_000, 20_000)).toBe(0);
    expect(speedBonus(10_000, 20_000)).toBe(30);
    expect(speedBonus(5_000, 0)).toBe(0);
  });
});

describe("computeScore", () => {
  it("awards base + speed for a correct answer", () => {
    expect(computeScore({ correct: true, elapsedMs: 0, timePerRoundMs: 20_000, streakBefore: 0, hintUsed: false })).toBe(160);
  });

  it("applies the hint penalty before the multiplier", () => {
    const withHint = computeScore({ correct: true, elapsedMs: 0, timePerRoundMs: 20_000, streakBefore: 0, hintUsed: true });
    expect(withHint).toBe(135);
  });

  it("applies the streak multiplier", () => {
    expect(computeScore({ correct: true, elapsedMs: 0, timePerRoundMs: 20_000, streakBefore: 3, hintUsed: false })).toBe(192);
  });

  it("adds the clue-ladder bonus before the multiplier", () => {
    expect(computeScore({ correct: true, elapsedMs: 0, timePerRoundMs: 20_000, streakBefore: 0, hintUsed: false, ladderBonus: 50 })).toBe(210);
    expect(computeScore({ correct: false, elapsedMs: 0, timePerRoundMs: 20_000, streakBefore: 0, hintUsed: false, ladderBonus: 50 })).toBe(0);
  });

  it("awards nothing for a wrong answer", () => {
    expect(computeScore({ correct: false, elapsedMs: 0, timePerRoundMs: 20_000, streakBefore: 5, hintUsed: false })).toBe(0);
  });
});
