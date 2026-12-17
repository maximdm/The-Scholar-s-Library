"use client";

import { useState } from "react";
import { poemManifest } from "@/content/poems/manifest";
import { loadPoem } from "@/lib/poems/load";
import type { Poem } from "@/lib/poems/types";
import { judgeLine, type LineVerdict } from "@/lib/poetry/practice";

const VERDICT_TEXT: Record<LineVerdict, string> = {
  correct: "That is the line.",
  close: "Very close. Compare your wording with the line below.",
  wrong: "Not quite. Read the line below, then try the next one.",
};

const VERDICT_TONE: Record<LineVerdict, string> = {
  correct: "text-gold",
  close: "text-blue",
  wrong: "text-rose",
};

/** How many preceding lines stay visible while recalling the next one. */
const WINDOW = 4;

export function PoemPractice() {
  const [poemId, setPoemId] = useState<string | null>(null);
  const [poem, setPoem] = useState<Poem | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sectionIndex, setSectionIndex] = useState(0);
  const [lineIndex, setLineIndex] = useState(1);
  const [input, setInput] = useState("");
  const [verdict, setVerdict] = useState<LineVerdict | null>(null);
  const [revealed, setRevealed] = useState(false);

  const section = poem?.sections[sectionIndex];
  const total = section?.lines.length ?? 0;
  const complete = total > 0 && lineIndex >= total;
  const target = complete ? null : section?.lines[lineIndex];

  function resetRound(nextLine = 1) {
    setLineIndex(nextLine);
    setInput("");
    setVerdict(null);
    setRevealed(false);
  }

  async function choosePoem(id: string) {
    setPoemId(id);
    setPoem(null);
    setError(null);
    setLoading(true);
    try {
      const loaded = await loadPoem(id);
      if (!loaded) throw new Error("missing poem");
      setPoem(loaded);
      setSectionIndex(0);
      resetRound(1);
    } catch {
      setError("That text could not be loaded. Try again.");
    } finally {
      setLoading(false);
    }
  }

  function chooseSection(index: number) {
    setSectionIndex(index);
    resetRound(1);
  }

  function check(event: React.FormEvent) {
    event.preventDefault();
    if (!target) return;
    setVerdict(judgeLine(input, target));
    setRevealed(true);
  }

  function nextLine() {
    resetRound(lineIndex + 1);
  }

  function previousLine() {
    resetRound(Math.max(1, lineIndex - 1));
  }

  function nextSection() {
    if (!poem) return;
    setSectionIndex((index) => Math.min(poem.sections.length - 1, index + 1));
    resetRound(1);
  }

  return (
    <div className="space-y-4">
      <section aria-labelledby="works-list" className="card p-4 sm:p-5">
        <h2 id="works-list" className="font-label text-[11px] uppercase tracking-wider text-gold">
          Choose a work
        </h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {poemManifest.map((entry) => (
            <li key={entry.id}>
              <button
                type="button"
                aria-pressed={entry.id === poemId}
                onClick={() => void choosePoem(entry.id)}
                className={`h-full w-full rounded-lg px-4 py-3 text-left outline outline-1 transition-colors ${
                  entry.id === poemId
                    ? "bg-sand-container outline-gold-leaf"
                    : "bg-desk outline-outline-quiet hover:bg-wood"
                }`}
              >
                <span className="block font-headline text-sm text-parchment">{entry.title}</span>
                <span className="mt-0.5 block font-label text-[10px] uppercase tracking-wider text-outline">
                  {entry.author}
                  {entry.translator ? ` · tr. ${entry.translator}` : ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div aria-live="polite">
          {loading && <p className="mt-3 font-label text-xs text-faded">Loading the text…</p>}
          {error && <p className="mt-3 font-label text-xs text-rose">{error}</p>}
        </div>
      </section>

      {poem && section && (
        <section aria-labelledby="poem-round-title" className="card p-4 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="eyebrow">
                {poem.author} · {poem.title}
              </p>
              <h2 id="poem-round-title" className="mt-1 font-headline text-2xl">
                {section.title}
              </h2>
            </div>
            <label className="font-label text-[10px] uppercase tracking-wider text-outline">
              Section
              <select
                value={sectionIndex}
                onChange={(event) => chooseSection(Number(event.target.value))}
                className="mt-1 block max-w-[16rem] rounded-lg bg-ink-deep px-3 py-2 font-label text-xs normal-case tracking-normal text-parchment outline outline-1 outline-outline-quiet focus:outline-gold"
              >
                {poem.sections.map((entry, index) => (
                  <option key={entry.id} value={index}>
                    {entry.title} · {entry.lines.length} lines
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <div
              className="h-1 flex-1 overflow-hidden rounded-full bg-wood"
              role="progressbar"
              aria-label="Section progress"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={Math.min(lineIndex, total)}
            >
              <div
                className="h-full rounded-full bg-gold transition-[width]"
                style={{ width: `${total === 0 ? 0 : (Math.min(lineIndex, total) / total) * 100}%` }}
              />
            </div>
            <span className="shrink-0 font-label text-[10px] tabular-nums text-outline">
              {Math.min(lineIndex, total)} / {total}
            </span>
          </div>

          <ol aria-label="Lines before the one to recall" className="mt-4 space-y-1.5 font-body text-base leading-relaxed sm:text-lg">
            {section.lines.slice(Math.max(0, lineIndex - WINDOW), lineIndex).map((line, index, shown) => (
              <li
                key={`${lineIndex}-${index}`}
                className={index === shown.length - 1 ? "text-parchment" : "text-faded"}
              >
                {line}
              </li>
            ))}
          </ol>

          {complete ? (
            <div className="mt-5 space-y-3 border-t border-outline-quiet/50 pt-5">
              <p className="font-headline text-xl">Section complete</p>
              <p className="font-body text-sm text-faded">
                You worked through every line in {section.title}.
              </p>
              <div className="flex flex-wrap gap-2">
                {sectionIndex < poem.sections.length - 1 && (
                  <button type="button" onClick={nextSection} className="btn-primary">
                    Next section
                  </button>
                )}
                <button type="button" onClick={() => resetRound(1)} className="btn-secondary">
                  Practise again
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={check} className="mt-5 space-y-3 border-t border-outline-quiet/50 pt-5">
              <label htmlFor="poem-next-line" className="block font-label text-xs uppercase tracking-wider text-faded">
                What comes next?
              </label>
              <textarea
                id="poem-next-line"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                rows={2}
                autoComplete="off"
                className="w-full resize-y rounded-lg bg-ink-deep px-4 py-3 font-body text-parchment outline outline-1 outline-outline-quiet placeholder:text-outline focus:outline-gold"
                placeholder="Type the next line…"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button type="submit" disabled={!input.trim()} className="btn-primary disabled:opacity-40">
                  Check
                </button>
                <button type="button" onClick={() => setRevealed(true)} className="btn-secondary">
                  Show answer
                </button>
                {lineIndex > 1 && (
                  <button type="button" onClick={previousLine} className="btn-ghost">
                    ← Previous
                  </button>
                )}
                {revealed && (
                  <button type="button" onClick={nextLine} className="btn-ghost">
                    Next line →
                  </button>
                )}
              </div>

              <div aria-live="polite">
                {verdict && (
                  <p className={`font-label text-xs ${VERDICT_TONE[verdict]}`}>{VERDICT_TEXT[verdict]}</p>
                )}
                {revealed && target && (
                  <div className="mt-2 rounded-lg bg-blue-container px-4 py-3 font-body text-sm text-blue">
                    <p className="font-label text-[10px] uppercase tracking-wider">The line</p>
                    <p className="mt-1">{target}</p>
                  </div>
                )}
              </div>
            </form>
          )}

          <p className="mt-5 font-label text-[10px] leading-relaxed text-outline">
            {poem.translator
              ? `Translated by ${poem.translator}${poem.translationYear ? ` (${poem.translationYear})` : ""} · `
              : ""}
            source: {poem.sourceRef} · public domain
          </p>
        </section>
      )}
    </div>
  );
}
