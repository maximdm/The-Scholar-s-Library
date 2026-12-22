import Link from "next/link";
import type { ReactNode } from "react";
import type { Frontmatter } from "@/lib/content/types";
import { eraLabel } from "@/lib/content/labels";
import { getScenario } from "@/lib/campaign/registry";
import { ArticleListen } from "./ArticleListen";

const kindLabels: Record<Frontmatter["kind"], string> = {
  thinker: "Thinker",
  idea: "Idea",
  school: "School",
  work: "Work",
};

export function ArticleLayout({
  frontmatter,
  children,
  unlockedBy = [],
}: {
  frontmatter: Frontmatter;
  children: ReactNode;
  unlockedBy?: string[];
}) {
  const chips = [
    eraLabel(frontmatter.era),
    frontmatter.school,
    frontmatter.place,
  ].filter((chip): chip is string => Boolean(chip));

  return (
    <article className="animate-fade-in space-y-8">
      <header className="space-y-3">
        <nav aria-label="Breadcrumb" className="font-label text-xs text-outline">
          <Link href="/atlas" className="hover:text-gold">The Atlas</Link>
          <span aria-hidden="true"> / </span>
          {kindLabels[frontmatter.kind]}
        </nav>
        <h1 className="text-balance font-headline text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
          {frontmatter.title}
        </h1>
        {frontmatter.lifespan && (
          <p className="font-label text-sm text-outline">{frontmatter.lifespan}</p>
        )}
        <p className="max-w-2xl font-body text-lg italic leading-relaxed text-faded">
          {frontmatter.summary}
        </p>
        <div className="flex flex-wrap gap-2">
          {chips.map((chip) => (
            <span key={chip} className="chip">{chip}</span>
          ))}
        </div>
      </header>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="prose-library min-w-0">{children}</div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="card p-4">
            <p className="font-label text-[11px] uppercase tracking-wider text-gold">At a glance</p>
            <p className="mt-2 font-body text-sm leading-relaxed text-faded">{frontmatter.summary}</p>
          </div>

          <ArticleListen />

          <div className="card p-4">
            <p className="font-label text-[11px] uppercase tracking-wider text-gold">In dialogue with</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {frontmatter.related.length === 0 && <p className="font-body text-sm text-outline">No links yet.</p>}
              {frontmatter.related.map((slug) => (
                <span key={slug} className="rounded-full bg-wood px-2.5 py-1 font-label text-[11px] text-faded">
                  {slug}
                </span>
              ))}
            </div>
          </div>

          <nav aria-label="Explore" className="card p-4">
            <p className="font-label text-[11px] uppercase tracking-wider text-gold">Keep exploring</p>
            <ul className="mt-2 space-y-2 font-label text-xs">
              <li><Link href="/atlas/mind-map" className="text-parchment hover:text-gold">Trace in the concept graph →</Link></li>
              <li><Link href="/atlas/map" className="text-parchment hover:text-gold">Locate on the map →</Link></li>
              <li><Link href="/collage" className="text-parchment hover:text-gold">Compose with these ideas →</Link></li>
              <li><Link href="/multiplayer" className="text-parchment hover:text-gold">Play Verse Relay →</Link></li>
              {unlockedBy.length > 0 && (
                <li><Link href={`/campaign/${unlockedBy[0]}`} className="text-parchment hover:text-gold">Unlock via {getScenario(unlockedBy[0])?.title ?? unlockedBy[0]} →</Link></li>
              )}
            </ul>
          </nav>

          <p className="font-label text-[11px] leading-relaxed text-outline">
            Verified {frontmatter.reviewedAt} · {frontmatter.sourceRef}
          </p>
        </aside>
      </div>
    </article>
  );
}
