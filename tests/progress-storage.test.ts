// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  LEGACY_PROGRESS_KEY,
  PREVIOUS_PROGRESS_KEY,
  PROGRESS_KEY,
  loadProgress,
  saveProgress,
} from "@/lib/progress/storage";
import { emptyProgress } from "@/lib/progress/types";

beforeEach(() => {
  window.localStorage.clear();
});

describe("progress storage (ADR-0027)", () => {
  it("migrates a stored v1 record all the way to v3 on read", () => {
    window.localStorage.setItem(
      LEGACY_PROGRESS_KEY,
      JSON.stringify({
        schemaVersion: 1,
        owner: { kind: "guest", guestId: "g1" },
        scenarios: {
          "king-of-elements": {
            stars: 3,
            bestScore: 900,
            completedRounds: 8,
            lastPlayedAt: "2026-12-16T10:00:00Z",
          },
        },
        unlockedDeepBlocks: ["pythagoras"],
        hintTokens: {},
        missedQuotes: [],
        updatedAt: "2026-12-16T10:00:00Z",
      }),
    );

    const loaded = loadProgress();
    expect(loaded?.schemaVersion).toBe(3);
    expect(loaded?.scenarios["king-of-elements"].bestScore).toBe(900);
    expect(loaded?.rewards).toEqual({ cards: [], titles: [] });
    expect(window.localStorage.getItem(PROGRESS_KEY)).not.toBeNull();
  });

  it("migrates a stored v2 record (under the previous key) to v3 on read", () => {
    window.localStorage.setItem(
      PREVIOUS_PROGRESS_KEY,
      JSON.stringify({
        schemaVersion: 2,
        owner: { kind: "guest", guestId: "g1" },
        scenarios: {},
        unlockedDeepBlocks: [],
        hintTokens: {},
        missedQuotes: ["cannot-step-twice"],
        rewards: { cards: ["king-of-elements"], titles: [] },
        daily: { lastPlayedOn: "2026-12-20", streak: 2, bestStreak: 2 },
        updatedAt: "2026-12-20T10:00:00Z",
      }),
    );
    const loaded = loadProgress();
    expect(loaded?.schemaVersion).toBe(3);
    expect(loaded?.rewards.cards).toEqual(["king-of-elements"]);
    expect(loaded?.review["cannot-step-twice"]?.dueOn).toBe("2026-12-20");
    expect(window.localStorage.getItem(PROGRESS_KEY)).not.toBeNull();
  });

  it("round-trips a v3 record under the v3 key", () => {
    const progress = emptyProgress({ kind: "guest", guestId: "g1" });
    saveProgress(progress);
    expect(window.localStorage.getItem(PROGRESS_KEY)).not.toBeNull();
    expect(loadProgress()).toEqual(progress);
  });
});
