import Link from "next/link";
import { loadAllArticles, sectionHref } from "@/lib/content/loader";
import { buildMapData, mapMaxValue } from "@/lib/graph/map-data";
import { ThoughtMap } from "@/components/atlas/ThoughtMap";

/**
 * Validates ADR-0011 in a real Next.js App Router build: the vendored library's
 * "use client" React entry hydrates with no browser globals at import time.
 */
export default function GeographicMapPage() {
  const articles = loadAllArticles();
  const data = buildMapData(articles);
  const maxValue = mapMaxValue(data);
  const located = articles.filter((a) => a.frontmatter.country);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="eyebrow">
          <Link href="/atlas" className="hover:text-gold">The Atlas</Link> / Map of Thought
        </p>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-headline text-3xl font-bold tracking-tight sm:text-4xl">Where thought happened</h1>
          <div className="flex gap-2 font-label text-xs" role="group" aria-label="View switch">
            <span className="rounded-full bg-gold-leaf/20 px-3 py-1 text-gold">Map</span>
            <Link href="/atlas/mind-map" className="rounded-full bg-wood px-3 py-1 text-faded hover:text-gold">Concept Graph</Link>
          </div>
        </div>
        <p className="max-w-2xl font-body text-faded">
          Country-level view of the atlas. A darker region means fewer entries; gold means more.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <ThoughtMap data={data} maxValue={maxValue} />

        <aside className="card p-5">
          <p className="font-label text-[11px] uppercase tracking-wider text-gold">Places in the atlas</p>
          <ul className="mt-3 space-y-2.5">
            {located.map((article) => (
              <li key={article.frontmatter.slug} className="flex items-baseline justify-between gap-3">
                <Link
                  href={sectionHref(article)}
                  className="font-body text-sm text-parchment hover:text-gold"
                >
                  {article.frontmatter.title}
                </Link>
                <span className="shrink-0 font-label text-[11px] uppercase tracking-wider text-outline">
                  {article.frontmatter.country}
                  {article.frontmatter.place ? ` · ${article.frontmatter.place}` : ""}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 font-label text-xs text-outline">
            {Object.keys(data).length} regions · {located.length} entries located
          </p>
        </aside>
      </div>

      <p className="font-label text-xs text-outline">
        Modern borders for orientation only — not a reconstruction of historical boundaries.
      </p>
    </div>
  );
}
