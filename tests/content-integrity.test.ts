import { describe, expect, it } from "vitest";
import {
  CollageCardSchema,
  FrontmatterSchema,
  PassageSchema,
  QuoteSchema,
} from "@/lib/content/schema";
import { allQuotes, fakeItems, quotesForScenario } from "@/content/quotes";
import { people } from "@/content/people";
import { implementedScenarios } from "@/lib/campaign/registry";
import { buildRounds } from "@/lib/game/build-rounds";
import { loadAllArticles } from "@/lib/content/loader";
import { normalizeAnswer } from "@/lib/game/answer-matching";

/**
 * ADR-0012 / ADR-0013 / ADR-0015: this suite is the gate that must exist BEFORE content
 * authoring scales. Every shipped item is checked here, not re-audited later.
 */
describe("quote pool integrity", () => {
  it("has unique ids", () => {
    expect(new Set(allQuotes.map((q) => q.id)).size).toBe(allQuotes.length);
  });

  it("does not ship the same line under two ids", () => {
    const byText = new Map<string, string>();
    for (const quote of allQuotes) {
      const previous = byText.get(quote.text);
      expect(
        previous === undefined || previous === quote.id,
        `"${quote.text}" appears as both ${previous} and ${quote.id}`,
      ).toBe(true);
      byText.set(quote.text, quote.id);
    }
  });

  it("every quote satisfies the strengthened verified contract", () => {
    for (const quote of allQuotes) {
      expect(() => QuoteSchema.parse(quote)).not.toThrow();
      expect(quote.verified).toBe(true);
      expect(quote.sourceRef.length).toBeGreaterThan(0);
      expect(quote.reviewedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("flags every non-firsthand line with a caveat", () => {
    for (const quote of allQuotes) {
      if (quote.attribution.caveatFlag) expect(quote.caveat?.length).toBeGreaterThan(0);
    }
  });

  it("excludes restricted items from the shipped quote pool", () => {
    expect(allQuotes.some((q) => q.rightsStatus === "restricted")).toBe(false);
  });

  it("resolves every attribution to a person record", () => {
    const ids = new Set(people.map((p) => p.id));
    for (const quote of allQuotes) expect(ids.has(quote.attribution.personId)).toBe(true);
  });

  it("resolves every alias through normalisation", () => {
    for (const quote of allQuotes) {
      expect(normalizeAnswer(quote.attribution.label)).toBeTruthy();
      for (const alias of quote.aliases) expect(normalizeAnswer(alias)).toBeTruthy();
    }
  });
});

describe("fabricated items", () => {
  it("stay out of the verified quote set", () => {
    const texts = new Set(allQuotes.map((q) => q.text));
    const ids = new Set(allQuotes.map((q) => q.id));
    expect(fakeItems.length).toBeGreaterThan(0);
    for (const fake of fakeItems) {
      expect(fake.isFake).toBe(true);
      expect(fake.explanation.length).toBeGreaterThan(0);
      expect(texts.has(fake.text)).toBe(false);
      expect(ids.has(fake.id)).toBe(false);
    }
  });

  it("gives every implemented scenario at least two forgeries", () => {
    for (const scenario of implementedScenarios) {
      const pool = fakeItems.filter((f) => f.scenarioIds.includes(scenario.id));
      expect(pool.length, scenario.id).toBeGreaterThanOrEqual(2);
    }
  });
});

describe("schema rejects invalid content", () => {
  const base = allQuotes[0];

  it("rejects a flagged line without a caveat", () => {
    expect(QuoteSchema.safeParse({ ...base, caveat: undefined }).success).toBe(false);
  });

  it("rejects verified: false", () => {
    expect(QuoteSchema.safeParse({ ...base, verified: false }).success).toBe(false);
  });

  it("rejects missing sourceRef", () => {
    expect(QuoteSchema.safeParse({ ...base, sourceRef: "" }).success).toBe(false);
  });

  it("rejects malformed reviewedAt", () => {
    expect(QuoteSchema.safeParse({ ...base, reviewedAt: "recently" }).success).toBe(false);
  });

  it("rejects restricted quotes", () => {
    expect(QuoteSchema.safeParse({ ...base, rightsStatus: "restricted" }).success).toBe(false);
  });

  it("rejects restricted collage cards", () => {
    expect(
      CollageCardSchema.safeParse({
        id: "some-card", text: "Some words", kind: "word",
        sourceRef: "internal", reviewedAt: "2026-12-16", rightsStatus: "restricted",
      }).success,
    ).toBe(false);
  });

  it("rejects uncleared Verse Relay passages", () => {
    expect(
      PassageSchema.safeParse({
        id: "a-passage", workId: "a-work", title: "A Work", author: "Someone",
        lines: ["one", "two", "three"], rightsStatus: "restricted",
        sourceRef: "internal", reviewedAt: "2026-12-16",
      }).success,
    ).toBe(false);
  });
});

describe("source-check contract", () => {
  it("only builds source-check rounds from explicitly classified lines", () => {
    let checked = 0;
    for (const scenario of implementedScenarios.filter((s) => s.kinds.includes("source-check"))) {
      const rounds = buildRounds(scenario, quotesForScenario(scenario.id), people, fakeItems);
      for (const round of rounds.filter((r) => r.kind === "source-check")) {
        checked += 1;
        const fake = fakeItems.find((f) => f.id === round.quoteId);
        if (fake) {
          expect(round.correctIndex).toBe(2);
          continue;
        }
        const quote = allQuotes.find((q) => q.id === round.quoteId);
        expect(quote?.transmission, round.roundId).toBeDefined();
        expect(quote?.transmission).not.toBe("reconstructed");
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});

describe("article integrity", () => {
  const articles = loadAllArticles();

  it("loads at least one article", () => {
    expect(articles.length).toBeGreaterThan(0);
  });

  it("every article has validated frontmatter", () => {
    for (const article of articles) {
      expect(() => FrontmatterSchema.parse(article.frontmatter)).not.toThrow();
      expect(article.frontmatter.verified).toBe(true);
      expect(article.frontmatter.sourceRef.length).toBeGreaterThan(0);
      expect(article.frontmatter.reviewedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("has unique article slugs and no self-links", () => {
    const slugs = articles.map((a) => a.frontmatter.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const article of articles) {
      expect(article.frontmatter.related).not.toContain(article.frontmatter.slug);
    }
  });
});
