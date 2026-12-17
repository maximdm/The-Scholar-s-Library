"use client";

import { useRef, useState } from "react";
import { setSudokuValue, sudokuConflicts, type SudokuState } from "@/lib/puzzles/sudoku";

const SIZE = 9;

function cellLabel(index: number, value: number, given: boolean): string {
  const row = Math.floor(index / SIZE) + 1;
  const col = (index % SIZE) + 1;
  const content = value === 0 ? "empty" : String(value);
  return `Row ${row}, column ${col}: ${content}${given ? ", given" : ""}`;
}

export function SudokuBoard({
  state,
  onChange,
}: {
  state: SudokuState;
  onChange: (state: SudokuState) => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const conflicts = new Set(sudokuConflicts(state));
  const selectedValue = selected === null ? 0 : state.values[selected];
  const canEdit = selected !== null && state.givens[selected] === 0;

  function moveTo(next: number) {
    if (selected === null) return;
    if (next < 0 || next >= SIZE * SIZE) return;
    if (Math.abs(next - selected) === 1 && Math.floor(next / SIZE) !== Math.floor(selected / SIZE)) return;
    setSelected(next);
    refs.current[next]?.focus();
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (selected === null) return;
    switch (event.key) {
      case "ArrowUp":
        event.preventDefault();
        moveTo(selected - SIZE);
        break;
      case "ArrowDown":
        event.preventDefault();
        moveTo(selected + SIZE);
        break;
      case "ArrowLeft":
        event.preventDefault();
        moveTo(selected - 1);
        break;
      case "ArrowRight":
        event.preventDefault();
        moveTo(selected + 1);
        break;
      case "Backspace":
      case "Delete":
      case "0":
        event.preventDefault();
        onChange(setSudokuValue(state, selected, 0));
        break;
      default:
        if (/^[1-9]$/.test(event.key)) {
          event.preventDefault();
          onChange(setSudokuValue(state, selected, Number(event.key)));
        }
    }
  }

  function paint(value: number) {
    if (selected === null) return;
    onChange(setSudokuValue(state, selected, value));
  }

  return (
    <div>
      <div
        role="grid"
        aria-label="Sudoku grid, 9 by 9"
        onKeyDown={handleKeyDown}
        className="mx-auto grid w-full max-w-md grid-cols-9 gap-px overflow-hidden rounded-lg bg-outline-quiet"
      >
        {Array.from({ length: SIZE }, (_, row) => (
          <div role="row" key={row} className="contents">
            {Array.from({ length: SIZE }, (_, col) => {
              const index = row * SIZE + col;
              const value = state.values[index];
              const given = state.givens[index] !== 0;
              const isSelected = selected === index;
              const conflict = conflicts.has(index);
              const sameValue = value !== 0 && value === selectedValue;
              const peer =
                selected !== null &&
                (Math.floor(selected / SIZE) === row ||
                  selected % SIZE === col ||
                  (Math.floor(Math.floor(selected / SIZE) / 3) === Math.floor(row / 3) &&
                    Math.floor((selected % SIZE) / 3) === Math.floor(col / 3)));
              return (
                <button
                  key={index}
                  ref={(element) => {
                    refs.current[index] = element;
                  }}
                  type="button"
                  role="gridcell"
                  aria-selected={isSelected}
                  aria-label={cellLabel(index, value, given)}
                  onClick={() => setSelected(index)}
                  className={[
                    "aspect-square font-label text-sm transition-colors sm:text-base",
                    given ? "font-semibold text-parchment" : "text-gold",
                    conflict ? "text-rose" : "",
                    isSelected
                      ? "bg-sand-container"
                      : sameValue
                        ? "bg-sand-container/60"
                        : peer
                          ? "bg-shelf"
                          : "bg-desk",
                    col === 2 || col === 5 ? "border-r-2 border-r-outline-quiet" : "",
                    row === 2 || row === 5 ? "border-b-2 border-b-outline-quiet" : "",
                  ].join(" ")}
                >
                  {value === 0 ? "" : value}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2" role="group" aria-label="Number pad">
        {Array.from({ length: SIZE }, (_, index) => index + 1).map((value) => (
          <button
            key={value}
            type="button"
            disabled={!canEdit}
            onClick={() => paint(value)}
            className="h-10 w-10 rounded-full bg-wood font-label text-sm text-parchment hover:bg-sand-container hover:text-gold disabled:opacity-40"
          >
            {value}
          </button>
        ))}
        <button
          type="button"
          disabled={!canEdit}
          onClick={() => paint(0)}
          className="h-10 rounded-full bg-wood px-4 font-label text-xs text-parchment hover:bg-sand-container hover:text-gold disabled:opacity-40"
        >
          Erase
        </button>
      </div>
      <p className="mt-3 text-center font-label text-[11px] text-outline">
        Arrow keys move, 1–9 fills, Backspace clears.
      </p>
    </div>
  );
}
