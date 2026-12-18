import { GraphEdgeSchema, GraphNodeSchema } from "@/lib/content/schema";
import type { Frontmatter, GraphEdge, GraphNode } from "@/lib/content/types";

/**
 * ADR-0008: nodes and edges are DERIVED from article frontmatter, never hand-written.
 * `related` slugs that have no article yet are reported as pendingLinks rather than
 * producing dangling edges or invented nodes.
 */
export function buildGraph(articles: Frontmatter[]): {
  nodes: GraphNode[];
  edges: GraphEdge[];
  pendingLinks: string[];
} {
  const nodes = articles.map((article) =>
    GraphNodeSchema.parse({
      id: article.slug,
      kind: article.kind,
      label: article.title,
      slug: article.slug,
    }),
  );

  const known = new Set(nodes.map((node) => node.id));
  const edges: GraphEdge[] = [];
  const pendingLinks = new Set<string>();
  const seenPairs = new Set<string>();

  for (const article of articles) {
    for (const target of article.related) {
      if (!known.has(target)) {
        pendingLinks.add(target);
        continue;
      }
      // `related` has no direction: A→B and B→A describe one connection.
      const key = [article.slug, target].sort().join("|");
      if (seenPairs.has(key)) continue;
      seenPairs.add(key);
      edges.push(
        GraphEdgeSchema.parse({
          source: article.slug,
          target,
          kind: "influenced",
        }),
      );
    }
  }

  return { nodes, edges, pendingLinks: Array.from(pendingLinks) };
}
