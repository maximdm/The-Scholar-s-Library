// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  LEGACY_PROGRESS_KEY,
  PROGRESS_KEY,
  loadProgress,
  saveProgress,
} from "@/lib/progress/storage";
import { emptyProgress } from "@/lib/progress/types";

beforeEach(() => {
  window.localStorage.clear();
});

describe("progress storage (ADR-0021)", () => {
  it("migrates a stored v1 record to v2 on read", () => {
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
    expect(loaded?.schemaVersion).toBe(2);
    expect(loaded?.scenarios["king-of-elements"].bestScore).toBe(900);
    expect(loaded?.rewards).toEqual({ cards: [], titles: [] });
    expect(window.localStorage.getItem(PROGRESS_KEY)).not.toBeNull();
  });

  it("round-trips a v2 record under the v2 key", () => {
    const progress = emptyProgress({ kind: "guest", guestId: "g1" });
    saveProgress(progress);
    expect(window.localStorage.getItem(PROGRESS_KEY)).not.toBeNull();
    expect(loadProgress()).toEqual(progress);
  });
});
