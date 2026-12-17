"use client";

import { useEffect, useState } from "react";
import { loadProgress } from "@/lib/progress/storage";

/** Reads the versioned local progress record for one scenario (ADR-0016). */
export function ScenarioStars({ scenarioId }: { scenarioId: string }) {
  const [stars, setStars] = useState<number | null>(null);

  useEffect(() => {
    setStars(loadProgress()?.scenarios[scenarioId]?.stars ?? 0);
  }, [scenarioId]);

  if (stars === null) {
    return <span aria-hidden="true" className="font-label text-xs text-outline">···</span>;
  }

  return (
    <span
      aria-label={`${stars} of 3 stars earned`}
      className={`font-label text-xs tracking-widest text-gold ${stars > 0 ? "animate-pop" : ""}`}
    >
      {"★".repeat(stars)}
      <span className="text-wood">{"★".repeat(3 - stars)}</span>
    </span>
  );
}
