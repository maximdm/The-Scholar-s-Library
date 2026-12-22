"use client";

import { useEffect, useState } from "react";
import { loadProgress } from "@/lib/progress/storage";
import { currentDailyStreak } from "@/lib/progress/types";

/**
 * Read-only streak display (ADR-0027). The streak itself is now earned by
 * finishing the daily challenge, never by visiting this page.
 */
export function DailyStreak({ dateKey }: { dateKey?: string }) {
  const [streak, setStreak] = useState<number | null>(null);
  const [best, setBest] = useState(0);
  const [doneToday, setDoneToday] = useState(false);

  useEffect(() => {
    const progress = loadProgress();
    if (!progress) {
      setStreak(0);
      return;
    }
    const key = dateKey ?? progress.daily.completedOn;
    setStreak(currentDailyStreak(progress, key));
    setBest(progress.daily.bestStreak);
    setDoneToday(Boolean(dateKey) && progress.daily.completedOn === dateKey);
  }, [dateKey]);

  return (
    <p
      className="inline-flex items-center gap-2 rounded-full bg-wood px-3 py-1.5 font-label text-xs text-faded"
      aria-live="polite"
    >
      <span aria-hidden="true" className="text-gold">✦</span>
      {streak === null ? (
        "Checking the register…"
      ) : doneToday ? (
        <>
          Challenge done — day <span className="text-gold">{streak}</span> of your streak
        </>
      ) : streak > 0 ? (
        <>
          Day <span className="text-gold">{streak}</span> at stake — finish today&apos;s challenge to keep it
        </>
      ) : (
        "Finish today's challenge to start a streak"
      )}
      {best > 1 && <span className="text-outline">· best {best}</span>}
    </p>
  );
}
