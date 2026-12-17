"use client";

import { useEffect, useState } from "react";
import { loadProgress } from "@/lib/progress/storage";

/** Reads the versioned local progress record (ADR-0016). */
export function ProgressSummary({ implementedIds }: { implementedIds: string[] }) {
  const [stars, setStars] = useState(0);
  const [completed, setCompleted] = useState(0);

  useEffect(() => {
    const progress = loadProgress();
    if (!progress) return;
    const entries = implementedIds.map((id) => progress.scenarios[id]).filter(Boolean);
    setStars(entries.reduce((sum, entry) => sum + entry.stars, 0));
    setCompleted(entries.length);
  }, [implementedIds]);

  const max = implementedIds.length * 3;
  const pct = max === 0 ? 0 : Math.round((stars / max) * 100);

  return (
    <div className="card p-5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-label text-xs uppercase tracking-wider text-gold">Your shelf</p>
        <p className="font-label text-xs text-outline">{stars} / {max} ★</p>
      </div>
      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-wood"
        role="progressbar"
        aria-label="Campaign stars collected"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div className="h-full rounded-full bg-gold transition-[width]" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 font-label text-xs text-faded">
        {completed} of {implementedIds.length} playable scenarios attempted · saved in this browser
      </p>
    </div>
  );
}
