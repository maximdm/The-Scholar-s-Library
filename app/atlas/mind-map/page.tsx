import Link from "next/link";
import { loadAllArticles, sectionHref } from "@/lib/content/loader";
import { buildGraph } from "@/lib/graph/build";
import { GraphCanvas } from "@/components/atlas/GraphCanvas";
import type { ConceptEdge, ConceptNode } from "@/components/atlas/GraphCanvas";

export default function MindMapPage() {
  const articles = loadAllArticles();
  const { nodes, edges, pendingLinks } = buildGraph(articles.map((a) => a.frontmatter));

  const conceptNodes: ConceptNode[] = nodes.map((node) => {
    const article = articles.find((a) => a.frontmatter.slug === node.id);
    return {
      id: node.id,
      label: node.label,
      kind: node.kind,
      href: article ? sectionHref(article) : "/campaign",
      era: article?.frontmatter.era,
      school: article?.frontmatter.school,
      scenarioId: article?.frontmatter.deepUnlockedBy[0],
    };
  });
  const conceptEdges: ConceptEdge[] = edges.map((e) => ({ source: e.source, target: e.target, kind: e.kind }));

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="eyebrow">
          <Link href="/atlas" className="hover:text-gold">The Atlas</Link> / Mind Map
        </p>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-headline text-3xl font-bold tracking-tight sm:text-4xl">Where ideas connect</h1>
          <div className="flex gap-2 font-label text-xs" role="group" aria-label="View switch">
            <span className="rounded-full bg-gold-leaf/20 px-3 py-1 text-gold">Concept Graph</span>
            <Link href="/atlas/map" className="rounded-full bg-wood px-3 py-1 text-faded hover:text-gold">Map</Link>
          </div>
        </div>
        <p className="max-w-2xl font-body text-faded">
          Nodes and edges are derived from the articles&apos; own links — never hand-written.
        </p>
      </header>

      <GraphCanvas nodes={conceptNodes} edges={conceptEdges} />

      {pendingLinks.length > 0 && (
        <p className="font-label text-xs text-outline">
          Pending links (no article yet): {pendingLinks.join(", ")}
        </p>
      )}
    </div>
  );
}
