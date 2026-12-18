import Link from "next/link";
import { loadAllArticles } from "@/lib/content/loader";
import { toMapEntry } from "@/lib/graph/map-data";
import type { MapEntry } from "@/lib/graph/map-data";
import { ThoughtMap } from "@/components/atlas/ThoughtMap";

/**
 * Validates ADR-0011 in a real Next.js App Router build: the vendored library's
 * "use client" React entry hydrates with no browser globals at import time.
 */
export default function GeographicMapPage() {
  const entries = loadAllArticles()
    .map(toMapEntry)
    .filter((entry): entry is MapEntry => entry !== null);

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
          Country-level view of the atlas. Lighter regions hold fewer entries and deeper gold holds
          more; select a country to see what is there.
        </p>
      </header>

      <ThoughtMap entries={entries} />

      <p className="font-label text-xs text-outline">
        Modern borders for orientation only — not a reconstruction of historical boundaries.
      </p>
    </div>
  );
}
