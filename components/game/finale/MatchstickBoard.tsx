"use client";

import { Fragment } from "react";
import {
  matchstickEquation,
  selectMatchstick,
  type MatchstickPosition,
  type MatchstickState,
} from "@/lib/puzzles/matchstick";

const SEGMENT_LABELS = [
  "top",
  "upper right",
  "lower right",
  "bottom",
  "lower left",
  "upper left",
  "middle",
];

const SEGMENT_POSITIONS = [
  "left-2 right-2 top-0 h-1.5",
  "right-0 top-2 bottom-1/2 w-1.5",
  "right-0 top-1/2 bottom-2 w-1.5",
  "left-2 right-2 bottom-0 h-1.5",
  "left-0 top-1/2 bottom-2 w-1.5",
  "left-0 top-2 bottom-1/2 w-1.5",
  "left-2 right-2 top-1/2 h-1.5 -translate-y-1/2",
];

function DigitGlyph({
  digitIndex,
  glyph,
  selected,
  hasSelection,
  onSegment,
}: {
  digitIndex: number;
  glyph: boolean[];
  selected: number | null;
  hasSelection: boolean;
  onSegment: (position: MatchstickPosition) => void;
}) {
  return (
    <div className="relative h-24 w-14" role="group" aria-label={`Digit ${digitIndex + 1}`}>
      {glyph.map((lit, segment) => {
        const isSelected = selected === segment;
        return (
          <button
            key={segment}
            type="button"
            disabled={!lit && !hasSelection}
            aria-pressed={isSelected}
            aria-label={`${SEGMENT_LABELS[segment]} match${lit ? ", lit" : ", empty"}${
              isSelected ? ", selected" : ""
            }`}
            onClick={() => onSegment({ digit: digitIndex, segment })}
            className={`absolute rounded-full transition-colors ${SEGMENT_POSITIONS[segment]} ${
              lit
                ? isSelected
                  ? "bg-parchment"
                  : "bg-gold hover:bg-gold-leaf"
                : hasSelection
                  ? "bg-wood hover:bg-sand-container"
                  : "bg-transparent"
            }`}
          />
        );
      })}
    </div>
  );
}

export function MatchstickBoard({
  state,
  onChange,
}: {
  state: MatchstickState;
  onChange: (state: MatchstickState) => void;
}) {
  const equation = matchstickEquation(state);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        {state.digits.map((glyph, digitIndex) => (
          <Fragment key={digitIndex}>
            <DigitGlyph
              digitIndex={digitIndex}
              glyph={glyph}
              selected={state.selected?.digit === digitIndex ? state.selected.segment : null}
              hasSelection={state.selected !== null}
              onSegment={(position) => onChange(selectMatchstick(state, position))}
            />
            {state.operators[digitIndex] && (
              <span aria-hidden="true" className="font-headline text-3xl text-parchment">
                {state.operators[digitIndex]}
              </span>
            )}
          </Fragment>
        ))}
      </div>
      <p className="text-center font-label text-xs text-outline" aria-live="polite">
        {equation ?? "That arrangement is not a valid equation yet."}
      </p>
      <p className="text-center font-label text-[11px] text-outline">
        Pick up one match, then place it on an empty slot.
      </p>
    </div>
  );
}
