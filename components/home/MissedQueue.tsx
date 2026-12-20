"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { loadProgress, saveProgress } from "@/lib/progress/storage";
import type { MissedQuoteEntry, MissedQuoteIndex } from "@/lib/progress/missed";

/**
 * "Return to your misses": the only consumer of ProgressRecord.missedQuotes.
 * Renders nothing until the player actually has a miss, so the home page stays quiet.
 */
export function MissedQueue({ index }: { index: MissedQuoteIndex }) {
  const [entries, setEntries] = useState<MissedQuoteEntry[]>([]);

  useEffect(() => {
    const progress = loadProgress();
    if (!progress) return;
    const seen = new Set<string>();
    const resolved: MissedQuoteEntry[] = [];
    for (const id of progress.missedQuotes) {
      const entry = index.byQuoteId[id] ?? index.byQuoteId[index.byRoundId[id] ?? ""];
      if (!entry || seen.has(entry.quoteId)) continue;
      seen.add(entry.quoteId);
      resolved.push(entry);
    }
    setEntries(resolved.slice(0, 5));
  }, [index]);

  if (entries.length === 0) return null;

  function dismiss(quoteId: string) {
    const progress = loadProgress();
    if (progress) {
      saveProgress({
        ...progress,
        missedQuotes: progress.missedQuotes.filter(
          (id) => id !== quoteId && index.byRoundId[id] !== quoteId,
        ),
        updatedAt: new Date().toISOString(),
      });
    }
    setEntries((current) => current.filter((entry) => entry.quoteId !== quoteId));
  }

  return (
    <section aria-labelledby="missed-title" className="card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="missed-title"
          className="font-label text-[11px] uppercase tracking-wider text-gold"
        >
          Return to your misses
        </h2>
        <p className="font-label text-[11px] text-outline">A second look is worth two first ones</p>
      </div>
      <ul className="mt-3 space-y-2">
        {entries.map((entry) => (
          <li key={entry.quoteId} className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-body text-sm text-parchment">&ldquo;{entry.text}&rdquo;</p>
              <p className="font-label text-[11px] text-faded">
                {entry.attribution} · {entry.scenarioTitle}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Link
                href={`/campaign/${entry.scenarioId}`}
                className="font-label text-[11px] text-gold hover:underline"
              >
                Replay →
              </Link>
              <button
                type="button"
                onClick={() => dismiss(entry.quoteId)}
                aria-label={`Dismiss ${entry.attribution}`}
                className="rounded-full px-1.5 font-label text-[11px] text-outline hover:text-gold"
              >
                ✕
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
