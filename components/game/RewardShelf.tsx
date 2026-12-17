"use client";

import { useEffect, useState } from "react";
import type { ScenarioReward } from "@/lib/content/types";
import { loadProgress } from "@/lib/progress/storage";
import { RewardCard } from "./RewardCard";

export interface RewardShelfEntry {
  reward: ScenarioReward;
  scenarioTitle: string;
}

/** ADR-0021: the cabinet on the campaign hub, read from local progress. */
export function RewardShelf({ entries }: { entries: RewardShelfEntry[] }) {
  const [cards, setCards] = useState<string[]>([]);

  useEffect(() => {
    setCards(loadProgress()?.rewards.cards ?? []);
  }, []);

  const earned = new Set(cards);

  return (
    <section aria-labelledby="cabinet" className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="cabinet" className="font-headline text-2xl">
          The Cabinet
        </h2>
        <p className="font-label text-xs text-outline">
          {earned.size} of {entries.length} cards
        </p>
      </div>
      <p className="font-body text-sm text-faded">
        Picture cards and titles earned by solving scenario finales.
      </p>
      <ul className="space-y-2">
        {entries.map(({ reward, scenarioTitle }) => (
          <li key={reward.scenarioId}>
            <RewardCard
              reward={reward}
              earned={earned.has(reward.scenarioId)}
              lockedLabel={scenarioTitle}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
