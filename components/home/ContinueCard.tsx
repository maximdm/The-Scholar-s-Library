"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { implementedScenarios } from "@/lib/campaign/registry";
import { loadProgress } from "@/lib/progress/storage";

interface ContinueEntry {
  id: string;
  title: string;
  stars: number;
}

/** Picks the most recently played scenario, else the first playable one (ADR-0016 record). */
export function ContinueCard() {
  const [entry, setEntry] = useState<ContinueEntry | null>(null);

  useEffect(() => {
    const progress = loadProgress();
    const played = implementedScenarios
      .map((scenario) => ({ scenario, record: progress?.scenarios[scenario.id] }))
      .filter((item) => item.record)
      .sort((a, b) => (b.record!.lastPlayedAt > a.record!.lastPlayedAt ? 1 : -1));
    const target = played[0]?.scenario ?? implementedScenarios[0];
    if (!target) return;
    setEntry({ id: target.id, title: target.title, stars: played[0]?.record?.stars ?? 0 });
  }, []);

  if (!entry) {
    return <div className="card h-[104px] animate-pulse" aria-hidden="true" />;
  }

  return (
    <Link
      href={`/campaign/${entry.id}`}
      className="card group flex items-center gap-4 p-5 transition-colors hover:outline-gold-leaf focus-visible:outline-2 focus-visible:outline-gold"
    >
      <div className="min-w-0 flex-1">
        <p className="font-label text-[11px] uppercase tracking-wider text-gold">
          {entry.stars > 0 ? "Continue" : "Start here"}
        </p>
        <p className="mt-1 truncate font-headline text-xl text-parchment group-hover:text-gold">
          {entry.title}
        </p>
        <div className="mt-3 h-1.5 w-full max-w-[180px] overflow-hidden rounded-full bg-wood">
          <div className="h-full rounded-full bg-gold" style={{ width: `${(entry.stars / 3) * 100}%` }} />
        </div>
      </div>
      <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold font-label text-lg text-ink-on-gold">
        ▸
      </span>
    </Link>
  );
}
