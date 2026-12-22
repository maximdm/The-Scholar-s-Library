"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { matchesSearch, normalizeSearchText } from "@/lib/content/search";

export interface AtlasEntry {
  slug: string;
  title: string;
  summary: string;
  eraLabel: string;
  school?: string;
  aliases?: string[];
  tags?: string[];
  href: string;
}

export interface AtlasQuoteMatch {
  id: string;
  text: string;
  attribution: string;
  href?: string;
}

export interface AtlasGroup {
  section: string;
  title: string;
  blurb: string;
  entries: AtlasEntry[];
}

const PAGE_SIZE = 12;

/**
 * Client-side search, section filter and pagination over the atlas.
 * Each category keeps its own page, so a page never mixes thinkers with ideas, schools or works.
 */
export function AtlasIndex({
  groups,
  quotes = [],
  initialQuery = "",
}: {
  groups: AtlasGroup[];
  quotes?: AtlasQuoteMatch[];
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [section, setSection] = useState<string>("all");
  const [pages, setPages] = useState<Record<string, number>>({});
  const normalized = normalizeSearchText(query);

  const filtered = useMemo(
    () =>
      groups
        .filter((group) => section === "all" || group.section === section)
        .map((group) => ({
          ...group,
          entries: normalized
            ? group.entries.filter((entry) =>
                matchesSearch(
                  [
                    entry.title,
                    entry.summary,
                    entry.eraLabel,
                    entry.school ?? "",
                    ...(entry.aliases ?? []),
                    ...(entry.tags ?? []),
                  ].join(" "),
                  normalized,
                ),
              )
            : group.entries,
        }))
        .filter((group) => group.entries.length > 0),
    [groups, normalized, section],
  );

  const total = filtered.reduce((sum, group) => sum + group.entries.length, 0);

  const quoteMatches = useMemo(
    () =>
      normalized
        ? quotes.filter((quote) => matchesSearch(`${quote.text} ${quote.attribution}`, normalized)).slice(0, 8)
        : [],
    [quotes, normalized],
  );

  function resetPages() {
    setPages({});
  }

  function goToPage(groupSection: string, next: number) {
    setPages((previous) => ({ ...previous, [groupSection]: next }));
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    document
      .getElementById(`group-${groupSection}`)
      ?.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
  }

  return (
    <div className="space-y-8">
      <div>
        <label htmlFor="atlas-search" className="font-label text-[11px] uppercase tracking-wider text-outline">
          Search the atlas
        </label>
        <div className="mt-2 flex items-center gap-2 rounded-full bg-ink-deep px-4 py-2 outline outline-1 outline-outline-quiet focus-within:outline-gold">
          <span aria-hidden="true" className="text-faded">⌕</span>
          <input
            id="atlas-search"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              resetPages();
            }}
            placeholder="Thinker, idea, school or era…"
            className="w-full bg-transparent font-body text-sm text-parchment placeholder:text-outline focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                resetPages();
              }}
              aria-label="Clear search"
              className="font-label text-xs text-faded hover:text-gold"
            >
              ✕
            </button>
          )}
        </div>
        <p className="mt-2 font-label text-xs text-outline" aria-live="polite">
          {normalized ? `${total} ${total === 1 ? "entry" : "entries"} match “${query.trim()}”` : `${total} entries`}
        </p>
      </div>

      <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        <div className="flex w-max gap-2 sm:w-auto sm:flex-wrap" role="group" aria-label="Filter by section">
          {[{ section: "all", title: "All" }, ...groups].map((group) => (
            <button
              key={group.section}
              type="button"
              aria-pressed={section === group.section}
              onClick={() => {
                setSection(group.section);
                resetPages();
              }}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 font-label text-xs transition-colors ${
                section === group.section ? "bg-gold-leaf text-ink-on-gold" : "bg-wood text-faded hover:text-gold"
              }`}
            >
              {group.title}
            </button>
          ))}
        </div>
      </div>

      {quoteMatches.length > 0 && (
        <section aria-labelledby="atlas-quote-matches" className="space-y-3">
          <h2 id="atlas-quote-matches" className="font-headline text-2xl">
            Quotes matching &ldquo;{query.trim()}&rdquo;
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {quoteMatches.map((quote) => (
              <li key={quote.id} className="card p-5">
                <p className="font-body text-base italic leading-relaxed text-parchment">
                  &ldquo;{quote.text}&rdquo;
                </p>
                <p className="mt-2 font-label text-xs text-faded">{quote.attribution}</p>
                <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-label text-xs">
                  <Link href={`/quotes/${quote.id}`} className="text-gold hover:underline">
                    Open the quote card →
                  </Link>
                  {quote.href && (
                    <Link href={quote.href} className="text-gold hover:underline">
                      Read the article →
                    </Link>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {filtered.length === 0 && quoteMatches.length === 0 && (
        <div className="card p-8 text-center">
          <p className="font-headline text-xl">Nothing on this shelf yet</p>
          <p className="mt-2 font-body text-sm text-faded">
            No entry matches that search. Try a thinker, an idea, a school or an era.
          </p>
        </div>
      )}

      {filtered.map((group) => {
        const totalPages = Math.max(1, Math.ceil(group.entries.length / PAGE_SIZE));
        const currentPage = Math.min(pages[group.section] ?? 1, totalPages);
        const start = (currentPage - 1) * PAGE_SIZE;
        const visible = group.entries.slice(start, start + PAGE_SIZE);

        return (
          <section
            key={group.section}
            aria-labelledby={`group-${group.section}`}
            className="scroll-mt-24 space-y-3"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <h2 id={`group-${group.section}`} className="font-headline text-2xl">
                {group.title}
              </h2>
              <p className="font-label text-[11px] uppercase tracking-wider text-outline">
                {group.entries.length} · {group.blurb}
              </p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((entry) => (
                <li key={entry.slug}>
                  <Link
                    href={entry.href}
                    className="card group flex h-full flex-col p-5 transition-colors hover:outline-gold-leaf focus-visible:outline-2 focus-visible:outline-gold"
                  >
                    <p className="font-label text-[11px] uppercase tracking-wider text-outline">
                      {entry.eraLabel}
                      {entry.school ? ` · ${entry.school}` : ""}
                    </p>
                    <h3 className="mt-1 font-headline text-lg text-parchment group-hover:text-gold">
                      {entry.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 font-body text-sm leading-relaxed text-faded">
                      {entry.summary}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>

            {totalPages > 1 && (
              <nav
                aria-label={`${group.title} pagination`}
                className="flex flex-wrap items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => goToPage(group.section, currentPage - 1)}
                  disabled={currentPage === 1}
                  className="rounded-full bg-wood px-4 py-2 font-label text-xs text-faded transition-colors hover:text-gold disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-faded"
                >
                  ← Previous
                </button>
                <p className="font-label text-xs text-outline" aria-live="polite">
                  Page {currentPage} of {totalPages} · entries {start + 1}–
                  {Math.min(start + PAGE_SIZE, group.entries.length)} of {group.entries.length}
                </p>
                <button
                  type="button"
                  onClick={() => goToPage(group.section, currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="rounded-full bg-wood px-4 py-2 font-label text-xs text-faded transition-colors hover:text-gold disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-faded"
                >
                  Next →
                </button>
              </nav>
            )}
          </section>
        );
      })}
    </div>
  );
}
