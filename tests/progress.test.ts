import { describe, expect, it } from "vitest";
import { mergeProgress } from "@/lib/progress/merge";
import {
  ProgressRecordV1Schema,
  emptyProgress,
  grantScenarioRewards,
  grantUnlocks,
  migrateProgressV1toV2,
  recordScenarioResult,
} from "@/lib/progress/types";

const guest = { kind: "guest" as const, guestId: "g1" };
const account = { kind: "account" as const, userId: "u1" };

describe("progress record", () => {
  it("starts empty with schemaVersion 2", () => {
    const p = emptyProgress(guest);
    expect(p.schemaVersion).toBe(2);
    expect(p.scenarios).toEqual({});
    expect(p.rewards).toEqual({ cards: [], titles: [] });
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

  it("rejects wrong owner kinds", () => {
    expect(() => mergeProgress(emptyProgress(account), emptyProgress(guest))).toThrow();
  });
});
