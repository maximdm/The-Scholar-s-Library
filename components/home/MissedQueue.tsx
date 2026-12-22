"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { loadProgress, saveProgress } from "@/lib/progress/storage";
import { dueReviewQuoteIds } from "@/lib/progress/types";
import type { MissedQuoteEntry, MissedQuoteIndex } from "@/lib/progress/missed";

interface QueueEntry extends MissedQuoteEntry {
  dueOn?: string;
}

/**
 * Due reviews first, then misses (ADR-0027): the spaced-repetition shelf.
 * Renders nothing until something is due or missed, so the home page stays quiet.
 */
export function MissedQueue({ index }: { index: MissedQuoteIndex }) {
  const [entries, setEntries] = useState<QueueEntry[]>([]);

  useEffect(() => {
    const progress = loadProgress();
    if (!progress) return;
    const seen = new Set<string>();
    const resolved: QueueEntry[] = [];
    const push = (quoteId: string, dueOn?: string) => {
      const entry = index.byQuoteId[quoteId];
      if (!entry || seen.has(entry.quoteId)) return;
      seen.add(entry.quoteId);
      resolved.push({ ...entry, dueOn });
    };
    for (const quoteId of dueReviewQuoteIds(progress)) {
      push(quoteId, progress.review[quoteId]?.dueOn);
    }
    for (const id of progress.missedQuotes) {
      const quoteId = index.byQuoteId[id] ? id : index.byRoundId[id];
      if (quoteId) push(quoteId, progress.review[quoteId]?.dueOn);
    }
    setEntries(resolved.slice(0, 5));
  }, [index]);

  if (entries.length === 0) return null;

  function dismiss(quoteId: string) {
    const progress = loadProgress();
    if (progress) {
      const review = { ...progress.review };
      delete review[quoteId];
      saveProgress({
        ...progress,
        missedQuotes: progress.missedQuotes.filter(
          (id) => id !== quoteId && index.byRoundId[id] !== quoteId,
        ),
        review,
      });
    }
    setEntries((current) => current.filter((entry) => entry.quoteId !== quoteId));
  }

  const dueCount = entries.filter((entry) => entry.dueOn && entry.dueOn <= new Date().toISOString().slice(0, 10)).length;

  return (
    <section aria-labelledby="missed-title" className="card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="missed-title"
          className="font-label text-[11px] uppercase tracking-wider text-gold"
        >
          {dueCount > 0 ? `Review due · ${dueCount}` : "Return to your misses"}
        </h2>
        <p className="font-label text-[11px] text-outline">
          {dueCount > 0 ? (
            <Link href="/review" className="text-gold hover:underline">
              Review {Math.min(dueCount, 5)} due →
            </Link>
          ) : (
            "A second look is worth two first ones"
          )}
        </p>
      </div>
      <ul className="mt-3 space-y-2">
        {entries.map((entry) => (
          <li key={entry.quoteId} className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-body text-sm text-parchment">&ldquo;{entry.text}&rdquo;</p>
              <p className="font-label text-[11px] text-faded">
                {entry.attribution} · {entry.scenarioTitle}
                {entry.dueOn ? ` · due ${entry.dueOn}` : ""}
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
