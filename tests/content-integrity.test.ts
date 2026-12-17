import { describe, expect, it } from "vitest";
import {
  CollageCardSchema,
  FrontmatterSchema,
  PassageSchema,
  QuoteSchema,
} from "@/lib/content/schema";
import { allQuotes, fakeItems } from "@/content/quotes";
import { people } from "@/content/people";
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
