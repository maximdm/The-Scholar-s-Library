import { describe, expect, it } from "vitest";
import { campaigns, implementedScenarios, scenarios } from "@/lib/campaign/registry";
import { allQuotes } from "@/content/quotes";
import { people } from "@/content/people";
import { works } from "@/content/works";
import { loadAllArticles } from "@/lib/content/loader";
import { getScenarioReward } from "@/lib/rewards/registry";

/** ADR-0010: registry integrity checks. */
describe("campaign registry", () => {
  it("registers all 12 campaigns and 38 scenarios", () => {
    expect(campaigns).toHaveLength(12);
    expect(scenarios).toHaveLength(38);
  });

  it("has unique scenario ids", () => {
    expect(new Set(scenarios.map((s) => s.id)).size).toBe(scenarios.length);
  });

  it("resolves every campaignId", () => {
    const ids = new Set(campaigns.map((c) => c.id));
    for (const scenario of scenarios) expect(ids.has(scenario.campaignId)).toBe(true);
  });

  it("has a non-empty roster for every scenario", () => {
    for (const scenario of scenarios) expect(scenario.roster.length).toBeGreaterThan(0);
  });

  it("resolves every quotePool id", () => {
    const ids = new Set(allQuotes.map((q) => q.id));
    for (const scenario of scenarios) {
      for (const quoteId of scenario.quotePool) expect(ids.has(quoteId)).toBe(true);
    }
  });

  it("resolves unlock grants to declared article deep blocks", () => {
    const articles = loadAllArticles();
    for (const scenario of scenarios) {
      for (const grant of scenario.unlocks) {
        const article = articles.find((a) => a.frontmatter.slug === grant);
        expect(article, `missing article for unlock ${grant}`).toBeDefined();
        expect(article!.frontmatter.deepUnlockedBy).toContain(scenario.id);
      }
    }
  });

  it("implemented scenarios have entity records and quote pools", () => {
    expect(implementedScenarios.length).toBe(38);
    const ids = new Set([...people.map((p) => p.id), ...works.map((w) => w.id)]);
    for (const scenario of implementedScenarios) {
      expect(scenario.quotePool.length).toBeGreaterThan(0);
      for (const entityId of scenario.roster) expect(ids.has(entityId)).toBe(true);
    }
  });

  it("completes the Asian Thought campaign: every roster member and unlock has an article", () => {
    const slugs = new Set(loadAllArticles().map((article) => article.frontmatter.slug));
    const asian = implementedScenarios.filter((scenario) => scenario.campaignId === "asian-thought");
    expect(asian).toHaveLength(3);
    for (const scenario of asian) {
      for (const slug of [...scenario.roster, ...scenario.unlocks]) {
        expect(slugs.has(slug), `${scenario.id}: missing article for ${slug}`).toBe(true);
      }
    }
  });

  it("implemented scenarios declare a finale and a reward card", () => {
    for (const scenario of implementedScenarios) {
      expect(scenario.finale, `missing finale for ${scenario.id}`).toBeDefined();
      const reward = getScenarioReward(scenario.id);
      expect(reward, `missing reward for ${scenario.id}`).toBeDefined();
      expect(reward!.card.imageSrc).toMatch(/^\/images\/rewards\//);
      expect(reward!.card.alt.length).toBeGreaterThan(0);
      expect(reward!.card.rightsStatus).not.toBe("restricted");
    }
  });

  it("each implemented scenario has a full eight-round verified pool", () => {
    for (const scenario of implementedScenarios) {
      expect(scenario.quotePool).toHaveLength(8);
      for (const quoteId of scenario.quotePool) {
        const quote = allQuotes.find((q) => q.id === quoteId);
        expect(quote, `missing quote ${quoteId}`).toBeDefined();
        expect(quote!.scenarioIds).toContain(scenario.id);
        expect(quote!.distractors).toHaveLength(3);
      }
    }
  });
});
