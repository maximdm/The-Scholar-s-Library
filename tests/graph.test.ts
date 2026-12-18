import { describe, expect, it } from "vitest";
import { loadAllArticles } from "@/lib/content/loader";
import { buildGraph } from "@/lib/graph/build";
import { buildMapData, mapMaxValue } from "@/lib/graph/map-data";

describe("buildGraph", () => {
  const articles = loadAllArticles();
  const { nodes, edges, pendingLinks } = buildGraph(articles.map((a) => a.frontmatter));

  it("creates one node per article", () => {
    expect(nodes.length).toBeGreaterThanOrEqual(6);
    expect(new Set(nodes.map((n) => n.id)).size).toBe(nodes.length);
  });

  it("never emits a dangling edge", () => {
    const ids = new Set(nodes.map((n) => n.id));
    for (const edge of edges) {
      expect(ids.has(edge.source)).toBe(true);
      expect(ids.has(edge.target)).toBe(true);
    }
  });

  it("builds a connected graph from frontmatter links", () => {
    expect(edges.length).toBeGreaterThan(0);
    expect(pendingLinks).toEqual([]);
  });

  it("emits each connected pair once when both articles link to each other", () => {
    const pairs = edges.map((edge) => [edge.source, edge.target].sort().join("|"));
    expect(new Set(pairs).size).toBe(pairs.length);
  });

  it("reports unresolved related slugs as pending instead of inventing nodes", () => {
    const synthetic = [
      {
        slug: "alpha", kind: "idea" as const, title: "Alpha", summary: "s", era: "ancient-greece" as const,
        tags: [], aliases: [], related: ["missing-beta"], deepUnlockedBy: [], rightsStatus: "public-domain" as const,
        verified: true as const, sourceRef: "internal", reviewedAt: "2026-12-16",
      },
    ];
    const result = buildGraph(synthetic);
    expect(result.pendingLinks).toEqual(["missing-beta"]);
    expect(result.edges).toEqual([]);
  });
});

describe("buildMapData", () => {
  const articles = loadAllArticles();
  const data = buildMapData(articles);

  it("counts entries by ISO2 country from frontmatter", () => {
    const total = Object.values(data).reduce((sum, d) => sum + d.value, 0);
    expect(total).toBe(articles.filter((a) => a.frontmatter.country).length);
    expect(data.GR?.value).toBeGreaterThan(0);
  });

  it("produces resolvable article links and a usable scale domain", () => {
    for (const datum of Object.values(data)) expect(datum.href.startsWith("/atlas/")).toBe(true);
    expect(mapMaxValue(data)).toBeGreaterThanOrEqual(1);
  });
});
