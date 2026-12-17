"use client";

import { toggleLightsOut, type LightsOutState } from "@/lib/puzzles/lights-out";

export function LightsOutBoard({
  state,
  onChange,
}: {
  state: LightsOutState;
  onChange: (state: LightsOutState) => void;
}) {
  return (
    <div className="space-y-4">
      <div
        role="group"
        aria-label={`Lights Out grid, ${state.size} by ${state.size}`}
        className="mx-auto grid max-w-sm gap-2"
        style={{ gridTemplateColumns: `repeat(${state.size}, minmax(0, 1fr))` }}
      >
        {state.lights.map((lit, index) => {
          const row = Math.floor(index / state.size) + 1;
          const col = (index % state.size) + 1;
          return (
            <button
              key={index}
              type="button"
              aria-pressed={lit}
              aria-label={`Light ${row}, ${col}: ${lit ? "on" : "off"}`}
              onClick={() => onChange(toggleLightsOut(state, index))}
              className={`aspect-square rounded-md transition-colors ${
                lit
                  ? "bg-gold ring-2 ring-gold-leaf"
                  : "bg-wood hover:bg-sand-container"
              }`}
            />
          );
        })}
      </div>
      <p className="text-center font-label text-[11px] text-outline">
        Pressing a light flips it and its neighbours. Turn every light off.
      </p>
    </div>
  );
}
