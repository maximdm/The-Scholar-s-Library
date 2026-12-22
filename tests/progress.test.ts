import { describe, expect, it } from "vitest";
import { mergeProgress } from "@/lib/progress/merge";
import {
  ProgressRecordV1Schema,
  ProgressRecordV2Schema,
  applyReviewOutcomes,
  currentDailyStreak,
  dueReviewQuoteIds,
  emptyProgress,
  grantScenarioRewards,
  grantUnlocks,
  migrateProgressV1toV2,
  migrateProgressV2toV3,
  recordDailyChallenge,
  recordReflection,
  recordScenarioResult,
} from "@/lib/progress/types";

const guest = { kind: "guest" as const, guestId: "g1" };
const account = { kind: "account" as const, userId: "u1" };

describe("progress record", () => {
  it("starts empty with schemaVersion 3", () => {
    const p = emptyProgress(guest);
    expect(p.schemaVersion).toBe(3);
    expect(p.scenarios).toEqual({});
    expect(p.rewards).toEqual({ cards: [], titles: [] });
    expect(p.review).toEqual({});
    expect(p.reflections).toEqual({});
    expect(p.owner.kind).toBe("guest");
  });

  it("keeps the best result and unions missed quotes", () => {
    let p = recordScenarioResult(emptyProgress(guest), "king-of-elements", {
      stars: 2, score: 500, completedRounds: 8, missedQuotes: ["r3"],
    });
    p = recordScenarioResult(p, "king-of-elements", {
      stars: 1, score: 200, completedRounds: 4, missedQuotes: ["r5"],
    });
    expect(p.scenarios["king-of-elements"].stars).toBe(2);
    expect(p.scenarios["king-of-elements"].bestScore).toBe(500);
    expect(p.missedQuotes).toEqual(["r3", "r5"]);
  });

  it("clears a missed quote once it is answered correctly later", () => {
    let p = recordScenarioResult(emptyProgress(guest), "king-of-elements", {
      stars: 1,
      score: 100,
      completedRounds: 8,
      missedQuotes: ["all-things-are-water", "cannot-step-twice"],
    });
    p = recordScenarioResult(p, "king-of-elements", {
      stars: 2,
      score: 400,
      completedRounds: 8,
      clearedQuotes: ["all-things-are-water"],
    });
    expect(p.missedQuotes).toEqual(["cannot-step-twice"]);
  });

  it("grants unlocks without duplicates", () => {
    let p = grantUnlocks(emptyProgress(guest), ["pythagoras"]);
    p = grantUnlocks(p, ["pythagoras"]);
    expect(p.unlockedDeepBlocks).toEqual(["pythagoras"]);
  });

  it("grants reward cards and titles without duplicates", () => {
    let p = grantScenarioRewards(emptyProgress(guest), {
      cards: ["king-of-elements"],
      titles: ["Keeper of the Arche"],
    });
    p = grantScenarioRewards(p, {
      cards: ["king-of-elements"],
      titles: ["Keeper of the Arche"],
    });
    expect(p.rewards.cards).toEqual(["king-of-elements"]);
    expect(p.rewards.titles).toEqual(["Keeper of the Arche"]);
  });

  it("migrates a v1 record without losing anything", () => {
    const v1 = ProgressRecordV1Schema.parse({
      schemaVersion: 1,
      owner: guest,
      scenarios: {
        "king-of-elements": {
          stars: 3,
          bestScore: 900,
          completedRounds: 8,
          lastPlayedAt: "2026-12-16T10:00:00Z",
        },
      },
      unlockedDeepBlocks: ["pythagoras"],
      hintTokens: { "king-of-elements": 2 },
      missedQuotes: ["r1"],
      updatedAt: "2026-12-16T10:00:00Z",
    });
    const v2 = migrateProgressV1toV2(v1);
    expect(v2.schemaVersion).toBe(2);
    expect(v2.scenarios["king-of-elements"].bestScore).toBe(900);
    expect(v2.unlockedDeepBlocks).toEqual(["pythagoras"]);
    expect(v2.hintTokens["king-of-elements"]).toBe(2);
    expect(v2.missedQuotes).toEqual(["r1"]);
    expect(v2.rewards).toEqual({ cards: [], titles: [] });
  });

  it("migrates a v2 record to v3: misses become due, the visit anchor is kept, no fake completion", () => {
    const v2 = ProgressRecordV2Schema.parse({
      schemaVersion: 2,
      owner: guest,
      scenarios: {},
      unlockedDeepBlocks: [],
      hintTokens: {},
      missedQuotes: ["all-things-are-water"],
      rewards: { cards: [], titles: [] },
      daily: { lastPlayedOn: "2026-12-20", streak: 3, bestStreak: 5 },
      updatedAt: "2026-12-20T10:00:00Z",
    });
    const v3 = migrateProgressV2toV3(v2, "2026-12-22T09:00:00Z");
    expect(v3.schemaVersion).toBe(3);
    expect(v3.review["all-things-are-water"]).toMatchObject({ dueOn: "2026-12-20", intervalDays: 1, correctStreak: 0, seenCount: 1 });
    expect(v3.daily.lastPlayedOn).toBe("2026-12-20");
    expect(v3.daily.completedOn).toBe("");
    expect(v3.daily.completedDays).toEqual(["2026-12-20"]);
    expect(v3.daily.streak).toBe(3);
    expect(dueReviewQuoteIds(v3, "2026-12-20")).toEqual(["all-things-are-water"]);
  });

  it("schedules reviews up the ladder and resets on a miss or a hint", () => {
    let p = emptyProgress(guest);
    p = applyReviewOutcomes(p, [{ quoteId: "q1", correct: false }], "2026-12-20", "2026-12-20T10:00:00Z");
    expect(p.review.q1).toMatchObject({ dueOn: "2026-12-21", intervalDays: 1, correctStreak: 0 });
    expect(p.missedQuotes).toEqual(["q1"]);

    p = applyReviewOutcomes(p, [{ quoteId: "q1", correct: true }], "2026-12-21", "2026-12-21T10:00:00Z");
    expect(p.review.q1).toMatchObject({ dueOn: "2026-12-24", intervalDays: 3, correctStreak: 1 });
    expect(p.missedQuotes).toEqual([]);

    p = applyReviewOutcomes(p, [{ quoteId: "q1", correct: true, hintUsed: true }], "2026-12-24", "2026-12-24T10:00:00Z");
    expect(p.review.q1).toMatchObject({ dueOn: "2026-12-25", intervalDays: 1, correctStreak: 0, correctCount: 2 });

    p = recordScenarioResult(p, "king-of-elements", {
      stars: 2,
      score: 300,
      completedRounds: 8,
      reviewOutcomes: [{ quoteId: "q1", correct: true }],
      reviewDay: "2026-12-25",
    }, "2026-12-25T10:00:00Z");
    expect(p.review.q1).toMatchObject({ dueOn: "2026-12-28", intervalDays: 3, correctStreak: 1 });
    expect(dueReviewQuoteIds(p, "2026-12-27")).toEqual([]);
    expect(dueReviewQuoteIds(p, "2026-12-28")).toEqual(["q1"]);
  });

  it("stores and clears reflections, capped at 500 characters", () => {
    let p = recordReflection(emptyProgress(guest), "q1", "  I disagree because the premise smuggles in the conclusion.  ");
    expect(p.reflections.q1).toBe("I disagree because the premise smuggles in the conclusion.");
    p = recordReflection(p, "q1", "x".repeat(600));
    expect(p.reflections.q1).toHaveLength(500);
    p = recordReflection(p, "q1", "   ");
    expect(p.reflections.q1).toBeUndefined();
  });

  it("earns the daily streak by completing the challenge, once per day", () => {
    let p = emptyProgress(guest);
    p = recordDailyChallenge(p, "2026-12-20", "2026-12-20T10:00:00Z");
    expect(p.daily).toMatchObject({ completedOn: "2026-12-20", streak: 1, bestStreak: 1 });
    const again = recordDailyChallenge(p, "2026-12-20", "2026-12-20T11:00:00Z");
    expect(again).toBe(p);
    p = recordDailyChallenge(p, "2026-12-21", "2026-12-21T10:00:00Z");
    expect(p.daily.streak).toBe(2);
    expect(p.daily.completedDays).toEqual(["2026-12-20", "2026-12-21"]);
    expect(currentDailyStreak(p, "2026-12-22")).toBe(2);
    expect(currentDailyStreak(p, "2026-12-23")).toBe(0);
    p = recordDailyChallenge(p, "2026-12-24", "2026-12-24T10:00:00Z");
    expect(p.daily.streak).toBe(1);
    expect(p.daily.bestStreak).toBe(2);
  });
});

describe("mergeProgress (guest → account)", () => {
  it("keeps the better per-scenario result and unions unlocks", () => {
    let g = recordScenarioResult(emptyProgress(guest), "king-of-elements", {
      stars: 3, score: 900, completedRounds: 8, missedQuotes: ["r1"],
    }, "2026-12-16T10:00:00Z");
    g = grantUnlocks(g, ["pythagoras"]);
    let a = recordScenarioResult(emptyProgress(account), "king-of-elements", {
      stars: 1, score: 100, completedRounds: 2,
    }, "2026-12-16T09:00:00Z");
    a = grantUnlocks(a, ["the-arche"]);

    const merged = mergeProgress(g, a);
    expect(merged.owner.kind).toBe("account");
    expect(merged.scenarios["king-of-elements"].stars).toBe(3);
    expect(merged.scenarios["king-of-elements"].bestScore).toBe(900);
    expect(merged.scenarios["king-of-elements"].lastPlayedAt).toBe("2026-12-16T10:00:00Z");
    expect(new Set(merged.unlockedDeepBlocks)).toEqual(new Set(["pythagoras", "the-arche"]));
    expect(merged.missedQuotes).toEqual(["r1"]);
  });

  it("unions reward cards and titles", () => {
    const g = grantScenarioRewards(emptyProgress(guest), {
      cards: ["king-of-elements"],
      titles: ["Keeper of the Arche"],
    });
    const a = grantScenarioRewards(emptyProgress(account), {
      cards: ["politicizing-philosophizing"],
      titles: ["Voice of the Forum"],
    });
    const merged = mergeProgress(g, a);
    expect(new Set(merged.rewards.cards)).toEqual(
      new Set(["king-of-elements", "politicizing-philosophizing"]),
    );
    expect(new Set(merged.rewards.titles)).toEqual(
      new Set(["Keeper of the Arche", "Voice of the Forum"]),
    );
  });

  it("does not add consumable hint tokens together", () => {
    const g = { ...emptyProgress(guest), hintTokens: { "king-of-elements": 3 } };
    const a = { ...emptyProgress(account), hintTokens: { "king-of-elements": 1 } };
    expect(mergeProgress(g, a).hintTokens["king-of-elements"]).toBe(1);
  });

  it("merges review state by later review, reflections account-first, and daily calendars", () => {
    let g = applyReviewOutcomes(emptyProgress(guest), [{ quoteId: "q1", correct: false }], "2026-12-20", "2026-12-20T10:00:00Z");
    g = recordReflection(g, "q1", "guest note");
    g = recordReflection(g, "q2", "guest only");
    g = recordDailyChallenge(g, "2026-12-20", "2026-12-20T10:00:00Z");
    let a = applyReviewOutcomes(emptyProgress(account), [{ quoteId: "q1", correct: true }], "2026-12-21", "2026-12-21T10:00:00Z");
    a = recordReflection(a, "q1", "account note");
    a = recordDailyChallenge(a, "2026-12-21", "2026-12-21T10:00:00Z");

    const merged = mergeProgress(g, a);
    expect(merged.review.q1.lastReviewedAt).toBe("2026-12-21T10:00:00Z");
    expect(merged.reflections.q1).toBe("account note");
    expect(merged.reflections.q2).toBe("guest only");
    expect(merged.daily.completedDays).toEqual(["2026-12-20", "2026-12-21"]);
    expect(merged.daily.bestStreak).toBe(2);
  });

  it("rejects wrong owner kinds", () => {
    expect(() => mergeProgress(emptyProgress(account), emptyProgress(guest))).toThrow();
  });
});
