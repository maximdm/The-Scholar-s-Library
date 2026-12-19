"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";

export interface AtlasEntry {
  slug: string;
  title: string;
  summary: string;
  eraLabel: string;
  school?: string;
  href: string;
}

export interface AtlasGroup {
  section: string;
  title: string;
  blurb: string;
  entries: AtlasEntry[];
}

const PAGE_SIZE = 12;

/** Client-side search, section filter and pagination over the atlas; data arrives as plain objects. */
export function AtlasIndex({ groups, initialQuery = "" }: { groups: AtlasGroup[]; initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [section, setSection] = useState<string>("all");
  const [page, setPage] = useState(1);
  const resultsRef = useRef<HTMLDivElement>(null);
  const normalized = query.trim().toLowerCase();

  const filtered = useMemo(
    () =>
      groups
        .filter((group) => section === "all" || group.section === section)
        .map((group) => ({
          ...group,
          entries: normalized
            ? group.entries.filter((entry) =>
                [entry.title, entry.summary, entry.eraLabel, entry.school ?? ""]
                  .join(" ")
                  .toLowerCase()
                  .includes(normalized),
              )
            : group.entries,
        }))
        .filter((group) => group.entries.length > 0),
    [groups, normalized, section],
  );

  const total = filtered.reduce((sum, group) => sum + group.entries.length, 0);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;

  // Flatten the groups, take one page's worth, then regroup the entries that land on it.
  const pageGroups = useMemo(() => {
    const result: Array<AtlasGroup & { totalEntries: number }> = [];
    let offset = 0;
    for (const group of filtered) {
      const from = Math.max(0, pageStart - offset);
      const to = Math.min(group.entries.length, pageStart + PAGE_SIZE - offset);
      if (from < to) {
        result.push({ ...group, entries: group.entries.slice(from, to), totalEntries: group.entries.length });
      }
      offset += group.entries.length;
      if (offset >= pageStart + PAGE_SIZE) break;
    }
    return result;
  }, [filtered, pageStart]);

  function goToPage(next: number) {
    setPage(next);
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    resultsRef.current?.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
  }

  return (
    <div className="space-y-6">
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
              setPage(1);
            }}
            placeholder="Thinker, idea, school or era…"
            className="w-full bg-transparent font-body text-sm text-parchment placeholder:text-outline focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setPage(1);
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
                setPage(1);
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

      {filtered.length === 0 && (
        <div className="card p-8 text-center">
          <p className="font-headline text-xl">Nothing on this shelf yet</p>
          <p className="mt-2 font-body text-sm text-faded">
            No entry matches that search. Try a thinker, an idea, a school or an era.
          </p>
        </div>
      )}

      <div ref={resultsRef} className="scroll-mt-24 space-y-6">
        {pageGroups.map((group) => (
          <section key={group.section} aria-labelledby={`group-${group.section}`} className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <h2 id={`group-${group.section}`} className="font-headline text-2xl">
                {group.title}
              </h2>
              <p className="font-label text-[11px] uppercase tracking-wider text-outline">
                {group.totalEntries} · {group.blurb}
              </p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {group.entries.map((entry) => (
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
          </section>
        ))}
      </div>

      {totalPages > 1 && (
        <nav aria-label="Atlas pagination" className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage === 1}
            className="rounded-full bg-wood px-4 py-2 font-label text-xs text-faded transition-colors hover:text-gold disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-faded"
          >
            ← Previous
          </button>
          <p className="font-label text-xs text-outline" aria-live="polite">
            Page {currentPage} of {totalPages} · entries {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, total)} of{" "}
            {total}
          </p>
          <button
            type="button"
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="rounded-full bg-wood px-4 py-2 font-label text-xs text-faded transition-colors hover:text-gold disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-faded"
          >
            Next →
          </button>
        </nav>
      )}
    </div>
  );
}
