"use client";

import { useState } from "react";
import type { RelayPassage } from "@/lib/realtime/contract";
import { ExcerptPractice } from "./ExcerptPractice";
import { PoemPractice } from "./PoemPractice";

type Mode = "works" | "excerpts";

const MODES: { id: Mode; label: string; note: string }[] = [
  { id: "works", label: "Full works", note: "Odyssey · Inferno · Othello · Gilgamesh" },
  { id: "excerpts", label: "Relay excerpts", note: "The short multiplayer passages" },
];

export function PoetryPractice({ passages }: { passages: RelayPassage[] }) {
  const [mode, setMode] = useState<Mode>("works");

  return (
    <div className="space-y-4">
      <div role="group" aria-label="Practice source" className="flex flex-wrap gap-2">
        {MODES.map((entry) => (
          <button
            key={entry.id}
            type="button"
            aria-pressed={mode === entry.id}
            onClick={() => setMode(entry.id)}
            className={`rounded-full px-4 py-2 text-left font-label text-xs transition-colors ${
              mode === entry.id
                ? "bg-gold-leaf text-ink-on-gold"
                : "bg-wood text-faded hover:text-gold"
            }`}
          >
            {entry.label}
            <span className="ml-2 hidden opacity-70 sm:inline">{entry.note}</span>
          </button>
        ))}
      </div>

      {mode === "works" ? <PoemPractice /> : <ExcerptPractice passages={passages} />}
    </div>
  );
}
