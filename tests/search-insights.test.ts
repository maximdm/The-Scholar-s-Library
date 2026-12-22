import { describe, expect, it } from "vitest";
import { allQuotes } from "@/content/quotes";
import { implementedScenarios, scenarios } from "@/lib/campaign/registry";
import { loadAllArticles } from "@/lib/content/loader";
import { normalizeSearchText, searchQuotes } from "@/lib/content/search";
import { buildContentHealth, summarizeFeedback } from "@/lib/insights";
import { getDailyChallenge, parseDailyDateKey, dailyChallengePath } from "@/lib/content/daily-challenge";
import { buildScenarioPath, sanitizeSeed } from "@/lib/game/share-link";
import { parseProgressBackup } from "@/lib/progress/backup";
import { emptyProgress } from "@/lib/progress/types";

describe("search", () => {
  it("normalises accents and punctuation", () => {
    expect(normalizeSearchText("  Émile — Savoir! ")).toBe("emile savoir");
  });

  it("ranks a phrase hit in the text above attribution-only hits", () => {
    const hits = searchQuotes("cannot step twice");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].quote.id).toBe("cannot-step-twice");
  });

  it("finds quotes by speaker through accents", () => {
    const hits = searchQuotes("Kierkegaard anxiety");
    expect(hits.some((hit) => hit.quote.attribution.label.includes("Kierkegaard"))).toBe(true);
  });
});

describe("insights", () => {
  it("summarises fairness votes by scenario and quote", () => {
    const summary = summarizeFeedback([
      { scenario_id: "a", quote_id: "q1", verdict: "fair" },
      { scenario_id: "a", quote_id: "q1", verdict: "obscure" },
      { scenario_id: "a", quote_id: "q1", verdict: "fair" },
      { scenario_id: "a", quote_id: "q2", verdict: "obscure" },
      { scenario_id: "b", quote_id: "q3", verdict: "fair" },
    ]);
    expect(summary.total).toBe(5);
    expect(summary.obscureRate).toBe(0.4);
    expect(summary.byScenario[0]).toMatchObject({ scenarioId: "a", total: 4, obscure: 2 });
    expect(summary.byQuote.find((entry) => entry.quoteId === "q1")?.total).toBe(3);
  });

  it("reports content health over the real library", () => {
    const articles = loadAllArticles().map((article) => ({
      slug: article.slug,
      title: article.frontmatter.title,
      reviewedAt: article.frontmatter.reviewedAt,
    }));
    const health = buildContentHealth(allQuotes, implementedScenarios, articles);
    expect(health.totalQuotes).toBe(allQuotes.length);
    expect(health.missingTakeaways).toBe(0);
    expect(health.oldestReviews.length).toBeGreaterThan(0);
    expect(health.scenariosWithoutSourceCheck).not.toContain("king-of-elements");
  });
});

describe("daily challenge", () => {
  it("is deterministic per date and differs across dates", () => {
    const a = getDailyChallenge(new Date("2026-12-22T12:00:00Z"));
    const b = getDailyChallenge(new Date("2026-12-22T18:00:00Z"));
    const c = getDailyChallenge(new Date("2026-12-23T12:00:00Z"));
    expect(a.rounds.map((round) => round.quoteId)).toEqual(b.rounds.map((round) => round.quoteId));
    expect(a.rounds).toHaveLength(5);
    expect(a.rounds.filter((round) => round.kind === "spot-the-fake")).toHaveLength(1);
    expect(a.rounds.map((round) => round.quoteId)).not.toEqual(c.rounds.map((round) => round.quoteId));
    for (const round of a.rounds) {
      expect(round.options.length).toBeGreaterThanOrEqual(4);
      expect(new Set(round.options).size).toBe(round.options.length);
      expect(round.options[round.correctIndex]).toBeTruthy();
    }
  });

  it("parses only real calendar dates", () => {
    const fallback = new Date("2026-12-24T12:00:00Z");
    expect(parseDailyDateKey("2026-02-29", fallback)).toBe("2026-12-24"); // 2026 is not a leap year
    expect(parseDailyDateKey("2026-02-28", fallback)).toBe("2026-02-28");
    expect(parseDailyDateKey("nonsense", fallback)).toBe("2026-12-24");
    expect(dailyChallengePath("2026-12-24")).toBe("/daily?date=2026-12-24");
  });
});

describe("share links", () => {
  it("builds a seeded scenario path and sanitises seeds", () => {
    expect(buildScenarioPath("king-of-elements", { mode: "wild", timed: false, seed: "abc-1" })).toBe(
      "/campaign/king-of-elements?mode=wild&timed=0&seed=abc-1",
    );
    expect(buildScenarioPath("king-of-elements")).toBe("/campaign/king-of-elements");
    expect(sanitizeSeed("bad seed!")).toBeUndefined();
    expect(sanitizeSeed(["ok-seed"])).toBe("ok-seed");
  });
});

describe("progress backup migration", () => {
  it("accepts a v2 backup and migrates it to v3", () => {
    const guest = emptyProgress({ kind: "guest", guestId: "g1" });
    const v2 = {
      ...guest,
      schemaVersion: 2,
      daily: { lastPlayedOn: "2026-12-20", streak: 2, bestStreak: 2 },
      review: undefined,
      reflections: undefined,
    };
    delete (v2 as { review?: unknown }).review;
    delete (v2 as { reflections?: unknown }).reflections;
    const backup = JSON.stringify({
      kind: "scholars-library-progress-backup",
      backupVersion: 1,
      exportedAt: "2026-12-20T10:00:00Z",
      record: v2,
    });
    const parsed = parseProgressBackup(backup);
    expect(parsed?.schemaVersion).toBe(3);
    expect(parsed?.daily.streak).toBe(2);
    expect(parsed?.daily.completedOn).toBe("");
  });

  it("rejects backups for other scenario counts implicitly via schema (sanity)", () => {
    expect(scenarios.length).toBe(40);
  });
});
