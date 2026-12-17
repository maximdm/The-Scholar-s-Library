import { describe, expect, it } from "vitest";
import { loadAllArticles, SECTIONS, sectionHref } from "@/lib/content/loader";
import { getScenario } from "@/lib/campaign/registry";

describe("atlas articles", () => {
  const articles = loadAllArticles();

  it("has articles in thinkers, ideas and schools", () => {
    const sections = new Set(articles.map((a) => a.section));
    expect(sections.has("thinkers")).toBe(true);
    expect(sections.has("ideas")).toBe(true);
    expect(sections.has("schools")).toBe(true);
  });

  it("matches frontmatter kind to its section", () => {
    for (const article of articles) {
      expect(article.frontmatter.kind).toBe(SECTIONS[article.section]);
    }
  });

  it("has unique slugs and a resolvable href", () => {
    const slugs = articles.map((a) => a.frontmatter.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const article of articles) {
      expect(sectionHref(article)).toBe(`/atlas/${article.section}/${article.slug}`);
    }
  });

  it("points every unlock source at a registered scenario", () => {
    for (const article of articles) {
      for (const scenarioId of article.frontmatter.deepUnlockedBy) {
        expect(getScenario(scenarioId), `unknown scenario ${scenarioId}`).toBeDefined();
      }
    }
  });

  it("gates deep notes on articles that declare an unlock source", () => {
    for (const article of articles) {
      if (article.frontmatter.deepUnlockedBy.length > 0) {
        expect(article.content).toContain("ScholarsNotes");
        expect(article.content).toContain(`blockId="${article.slug}"`);
      }
    }
  });
});
