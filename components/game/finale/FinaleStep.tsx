"use client";

import { useState } from "react";
import type { ScenarioDef } from "@/lib/content/types";
import {
  generateFinale,
  hintForFinale,
  isFinaleSolved,
  type FinaleOutcome,
  type FinalePuzzle,
} from "@/lib/puzzles";
import { LightsOutBoard } from "./LightsOutBoard";
import { MatchstickBoard } from "./MatchstickBoard";
import { SudokuBoard } from "./SudokuBoard";

const FINALE_LABELS = {
  sudoku: "Restore the index card",
  "lights-out": "Snuff the candles",
  matchstick: "Mend the notation",
} as const;

const FINALE_BRIEFS = {
  sudoku:
    "A spilled inkwell scattered the catalogue: place every label so each row and column repeats nothing.",
  "lights-out":
    "Each press turns the candle and its neighbours; darken the whole reading room to finish.",
  matchstick:
    "One match, one move, scholar's honour: mend the broken equation without snapping anything.",
} as const;

/** ADR-0020: unscored, untimed finale between the quiz and the summary. */
export function FinaleStep({
  scenario,
  onComplete,
}: {
  scenario: ScenarioDef;
  onComplete: (outcome: FinaleOutcome) => void;
}) {
  const [puzzle, setPuzzle] = useState<FinalePuzzle>(() =>
    generateFinale(scenario.finale!, scenario.id),
  );
  const [hintsUsed, setHintsUsed] = useState(0);
  const solved = isFinaleSolved(puzzle);

  function applyHint() {
    const next = hintForFinale(puzzle);
    if (!next) return;
    setPuzzle(next);
    setHintsUsed((count) => count + 1);
  }

  function restart() {
    setPuzzle(generateFinale(scenario.finale!, scenario.id));
    setHintsUsed(0);
  }

  const kind = scenario.finale?.kind;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <header className="space-y-1">
        <p className="eyebrow">The final trial</p>
        <h1 className="font-headline text-2xl sm:text-3xl">{scenario.title}</h1>
        <p className="font-body text-sm text-faded">
          {kind ? FINALE_LABELS[kind] : "Finale"} · unscored · no timer
        </p>
        {kind && <p className="font-body text-sm leading-relaxed text-faded">{FINALE_BRIEFS[kind]}</p>}
      </header>

      <section className="card p-4 sm:p-6" aria-label="Finale puzzle">
        {puzzle.kind === "sudoku" && (
          <SudokuBoard
            state={puzzle.state}
            onChange={(state) => setPuzzle({ kind: "sudoku", state })}
          />
        )}
        {puzzle.kind === "lights-out" && (
          <LightsOutBoard
            state={puzzle.state}
            onChange={(state) => setPuzzle({ kind: "lights-out", state })}
          />
        )}
        {puzzle.kind === "matchstick" && (
          <MatchstickBoard
            state={puzzle.state}
            onChange={(state) => setPuzzle({ kind: "matchstick", state })}
          />
        )}
      </section>

      {solved && (
        <p className="card border-l-2 border-l-gold p-4 font-label text-sm text-gold" role="status">
          Solved{hintsUsed === 0 ? " without a hint" : ""}. Claim your card and title.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={applyHint} disabled={solved} className="btn-secondary">
          Hint
        </button>
        <button type="button" onClick={restart} className="btn-secondary">
          Restart puzzle
        </button>
        <button
          type="button"
          onClick={() => onComplete({ status: "skipped", perfect: false, hintsUsed })}
          className="font-label text-sm text-faded hover:text-gold"
        >
          Skip finale
        </button>
        {solved && (
          <button
            type="button"
            onClick={() => onComplete({ status: "solved", perfect: hintsUsed === 0, hintsUsed })}
            className="btn-primary ml-auto"
          >
            Claim card
          </button>
        )}
      </div>
    </div>
  );
}
