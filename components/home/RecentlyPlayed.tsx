"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { implementedScenarios } from "@/lib/campaign/registry";
import { loadProgress } from "@/lib/progress/storage";

interface Recent {
  id: string;
  title: string;
  stars: number;
}

/** Horizontal strip of scenarios with saved progress, newest first. Hidden when empty. */
export function RecentlyPlayed() {
  const [items, setItems] = useState<Recent[] | null>(null);

  useEffect(() => {
    const progress = loadProgress();
    if (!progress) {
      setItems([]);
      return;
    }
    const recent = implementedScenarios
      .map((scenario) => ({ scenario, record: progress.scenarios[scenario.id] }))
      .filter((item) => item.record)
      .sort((a, b) => (b.record!.lastPlayedAt > a.record!.lastPlayedAt ? 1 : -1))
      .map((item) => ({ id: item.scenario.id, title: item.scenario.title, stars: item.record!.stars }));
    setItems(recent);
  }, []);

  if (!items || items.length === 0) return null;

  return (
    <section aria-labelledby="recently-played">
      <h2 id="recently-played" className="font-headline text-xl">Recently played</h2>
      <ul className="-mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {items.map((item) => (
          <li key={item.id} className="snap-start">
            <Link
              href={`/campaign/${item.id}`}
              className="card flex h-full w-44 flex-col p-4 hover:outline-gold-leaf"
            >
              <p className="font-headline text-base leading-snug text-parchment">{item.title}</p>
              <p className="mt-2 font-label text-xs tracking-widest text-gold" aria-label={`${item.stars} of 3 stars`}>
                {"★".repeat(item.stars)}
                <span className="text-wood">{"★".repeat(3 - item.stars)}</span>
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
