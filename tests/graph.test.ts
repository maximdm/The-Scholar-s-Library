import { describe, expect, it } from "vitest";
import { loadAllArticles } from "@/lib/content/loader";
import { buildGraph } from "@/lib/graph/build";
import { buildMapData } from "@/lib/graph/map-data";
import { filterMapEntries, groupMapEntries, mapMaxValue, normalizeCountryCode } from "@/lib/graph/map-entries";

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

  it("folds Martinique (MQ) into France instead of emitting an unsupported code", () => {
    // Regression: the vendored map throws on unknown ids and blanked /atlas/map.
    expect(data.MQ).toBeUndefined();
    const expectedFrance = articles.filter((a) => ["FR", "MQ"].includes(a.frontmatter.country ?? "")).length;
    expect(data.FR?.value).toBe(expectedFrance);
    expect(normalizeCountryCode("mq")).toBe("FR");
    expect(normalizeCountryCode("GR")).toBe("GR");
  });

  it("produces resolvable article links and a usable scale domain", () => {
    for (const datum of Object.values(data)) expect(datum.href.startsWith("/atlas/")).toBe(true);
    expect(mapMaxValue(data)).toBeGreaterThanOrEqual(1);
  });

  it("counts entries per country and keeps the first entry's link", () => {
    const entries = [
      { country: "GR", slug: "a", title: "A", href: "/atlas/thinkers/a", kind: "thinker", era: "ancient-greece" },
      { country: "GR", slug: "b", title: "B", href: "/atlas/ideas/b", kind: "idea", era: "ancient-greece" },
      { country: "IN", slug: "c", title: "C", href: "/atlas/schools/c", kind: "school", era: "asian-thought" },
    ];
    const grouped = groupMapEntries(entries);
    expect(grouped.GR.value).toBe(2);
    expect(grouped.GR.href).toBe("/atlas/thinkers/a");
    expect(grouped.IN.value).toBe(1);
    expect(grouped.GR.tooltip).toContain("2 entries");
  });
});

describe("filterMapEntries", () => {
  const entries = [
    { country: "GR", slug: "pythagoras", title: "Pythagoras", href: "/atlas/thinkers/pythagoras", kind: "thinker", era: "ancient-greece", place: "Samos" },
    { country: "GR", slug: "flux", title: "Flux", href: "/atlas/ideas/flux", kind: "idea", era: "ancient-greece" },
    { country: "IN", slug: "nagarjuna", title: "Nagarjuna", href: "/atlas/thinkers/nagarjuna", kind: "thinker", era: "asian-thought" },
  ];

  it("filters by kind and era", () => {
    expect(filterMapEntries(entries, { kind: "thinker" }).map((e) => e.slug)).toEqual(["pythagoras", "nagarjuna"]);
    expect(filterMapEntries(entries, { era: "asian-thought" }).map((e) => e.slug)).toEqual(["nagarjuna"]);
  });

  it("filters by region for map view presets", () => {
    const regional = [
      { ...entries[0], region: "mediterranean" },
      { ...entries[2], region: "india" },
    ];
    expect(filterMapEntries(regional, { regions: ["india"] }).map((e) => e.slug)).toEqual(["nagarjuna"]);
    expect(filterMapEntries(regional, { regions: [] })).toHaveLength(2);
  });

  it("searches title, place and country code", () => {
    expect(filterMapEntries(entries, { query: "samos" }).map((e) => e.slug)).toEqual(["pythagoras"]);
    expect(filterMapEntries(entries, { query: "nagar" }).map((e) => e.slug)).toEqual(["nagarjuna"]);
    expect(filterMapEntries(entries, { query: "gr" }).map((e) => e.slug)).toEqual(["pythagoras", "flux"]);
  });

  it("treats 'all' and an empty query as no filter", () => {
    expect(filterMapEntries(entries, { kind: "all", era: "all", query: "  " })).toHaveLength(3);
  });
});
