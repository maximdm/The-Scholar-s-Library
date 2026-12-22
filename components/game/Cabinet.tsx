"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { ScenarioReward } from "@/lib/content/types";
import { loadProgress } from "@/lib/progress/storage";
import { addDaysToKey, currentDailyStreak, dailyKey } from "@/lib/progress/types";
import { RewardCard } from "./RewardCard";
import type { RewardShelfEntry } from "./RewardShelf";

export interface CabinetCampaign {
  id: string;
  title: string;
  scenarioIds: string[];
}

/**
 * The player's cabinet (ADR-0021/0027): earned cards and titles, campaign
 * completion, and the daily-challenge calendar, all read from local progress.
 */
export function Cabinet({
  entries,
  campaigns,
  scenarioIds,
}: {
  entries: RewardShelfEntry[];
  campaigns: CabinetCampaign[];
  scenarioIds: string[];
}) {
  const [cards, setCards] = useState<string[] | null>(null);
  const [titles, setTitles] = useState<string[]>([]);
  const [played, setPlayed] = useState<Record<string, { stars: number; completedRounds: number }>>({});
  const [completedDays, setCompletedDays] = useState<string[]>([]);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);

  useEffect(() => {
    const progress = loadProgress();
    if (!progress) {
      setCards([]);
      return;
    }
    setCards(progress.rewards.cards);
    setTitles(progress.rewards.titles);
    setPlayed(progress.scenarios);
    setCompletedDays(progress.daily.completedDays);
    setStreak(currentDailyStreak(progress));
    setBestStreak(progress.daily.bestStreak);
  }, []);

  const earned = new Set(cards ?? []);
  const playedCount = scenarioIds.filter((id) => (played[id]?.completedRounds ?? 0) > 0).length;
  const totalStars = scenarioIds.reduce((sum, id) => sum + (played[id]?.stars ?? 0), 0);
  const today = dailyKey();
  const calendar = Array.from({ length: 84 }, (_, i) => addDaysToKey(today, i - 83));
  const done = new Set(completedDays);
  const recentDone = calendar.filter((day) => done.has(day)).length;

  return (
    <div className="space-y-8">
      <section aria-labelledby="cabinet-stats" className="grid gap-3 sm:grid-cols-4">
        {[
          { label: "Cards earned", value: cards === null ? "…" : `${earned.size} / ${entries.length}` },
          { label: "Titles earned", value: titles.length },
          { label: "Scenarios played", value: `${playedCount} / ${scenarioIds.length}` },
          { label: "Stars collected", value: totalStars },
          { label: "Daily streak", value: streak > 0 ? `${streak} days` : "—" },
          { label: "Best streak", value: bestStreak > 0 ? `${bestStreak} days` : "—" },
        ].map((stat) => (
          <div key={stat.label} className="card p-4 text-center">
            <p className="font-label text-[11px] uppercase tracking-wider text-outline">{stat.label}</p>
            <p className="mt-1 font-headline text-2xl text-parchment">{stat.value}</p>
          </div>
        ))}
        <div className="card p-4 text-center sm:col-span-2">
          <p className="font-label text-[11px] uppercase tracking-wider text-outline">Last 84 days</p>
          <p className="mt-2 flex flex-wrap justify-center gap-1" aria-hidden="true">
            {calendar.map((day) => (
              <span
                key={day}
                title={day}
                className={`h-2.5 w-2.5 rounded-[3px] ${done.has(day) ? "bg-gold" : "bg-wood"}`}
              />
            ))}
          </p>
          <p className="mt-2 font-body text-sm text-faded">
            {recentDone} challenge{recentDone === 1 ? "" : "s"} finished in the last 84 days
          </p>
        </div>
      </section>

      <section aria-labelledby="campaign-progress" className="space-y-3">
        <h2 id="campaign-progress" className="font-headline text-2xl">Campaign progress</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {campaigns.map((campaign) => {
            const doneCount = campaign.scenarioIds.filter((id) => (played[id]?.completedRounds ?? 0) > 0).length;
            const stars = campaign.scenarioIds.reduce((sum, id) => sum + (played[id]?.stars ?? 0), 0);
            return (
              <li key={campaign.id}>
                <Link
                  href={`/campaign?campaign=${campaign.id}`}
                  className="card group block p-4 hover:outline-gold-leaf focus-visible:outline-2 focus-visible:outline-gold"
                >
                  <p className="font-headline text-lg text-parchment group-hover:text-gold">{campaign.title}</p>
                  <p className="mt-1 font-label text-xs text-faded">
                    {doneCount} of {campaign.scenarioIds.length} played · {stars} stars
                  </p>
                  <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-wood" aria-hidden="true">
                    <span
                      className="block h-full rounded-full bg-gold"
                      style={{ width: `${campaign.scenarioIds.length ? (doneCount / campaign.scenarioIds.length) * 100 : 0}%` }}
                    />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {titles.length > 0 && (
        <section aria-labelledby="cabinet-titles" className="space-y-3">
          <h2 id="cabinet-titles" className="font-headline text-2xl">Titles</h2>
          <ul className="flex flex-wrap gap-2">
            {titles.map((title) => (
              <li key={title} className="rounded-full bg-sand-container px-3 py-1.5 font-label text-xs text-parchment">
                {title}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="cabinet-cards" className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="cabinet-cards" className="font-headline text-2xl">The Cabinet</h2>
          <p className="font-label text-xs text-outline">
            {cards === null ? "Checking the shelves…" : `${earned.size} of ${entries.length} cards`}
          </p>
        </div>
        <ul className="grid gap-3 lg:grid-cols-2">
          {entries.map(({ reward, scenarioTitle }: { reward: ScenarioReward; scenarioTitle: string }) => (
            <li key={reward.scenarioId}>
              <RewardCard reward={reward} earned={earned.has(reward.scenarioId)} lockedLabel={scenarioTitle} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
