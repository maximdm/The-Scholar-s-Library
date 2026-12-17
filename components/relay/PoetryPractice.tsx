"use client";

import { useMemo, useState } from "react";
import type { RelayPassage } from "@/lib/realtime/contract";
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

/** Solo, unscored recall practice over the Verse Relay passage pack. */
export function PoetryPractice({ passages }: { passages: RelayPassage[] }) {
  const [selectedId, setSelectedId] = useState(passages[0]?.id ?? "");
  const [lineIndex, setLineIndex] = useState(1);
  const [input, setInput] = useState("");
  const [verdict, setVerdict] = useState<LineVerdict | null>(null);
  const [revealed, setRevealed] = useState(false);

  const passage = useMemo(
    () => passages.find((entry) => entry.id === selectedId) ?? passages[0],
    [passages, selectedId],
  );

  if (!passage) return <p className="font-body text-faded">No passages available yet.</p>;

  const complete = lineIndex >= passage.lines.length;
  const target = complete ? null : passage.lines[lineIndex];

  function choose(id: string) {
    setSelectedId(id);
    setLineIndex(1);
    setInput("");
    setVerdict(null);
    setRevealed(false);
  }

  function check(event: React.FormEvent) {
    event.preventDefault();
    if (!target) return;
    setVerdict(judgeLine(input, target));
    setRevealed(true);
  }

  function next() {
    setLineIndex((index) => index + 1);
    setInput("");
    setVerdict(null);
    setRevealed(false);
  }

  function restart() {
    setLineIndex(1);
    setInput("");
    setVerdict(null);
    setRevealed(false);
  }

  return (
    <div className="space-y-4">
      <section aria-labelledby="poem-list" className="card p-4 sm:p-5">
        <h2 id="poem-list" className="font-label text-[11px] uppercase tracking-wider text-gold">
          Choose a poem
        </h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {passages.map((entry) => (
            <li key={entry.id}>
              <button
                type="button"
                aria-pressed={entry.id === selectedId}
                onClick={() => choose(entry.id)}
                className={`w-full rounded-lg px-4 py-3 text-left outline outline-1 transition-colors ${
                  entry.id === selectedId
                    ? "bg-sand-container outline-gold-leaf"
                    : "bg-desk outline-outline-quiet hover:bg-wood"
                }`}
              >
                <span className="block font-headline text-sm text-parchment">{entry.title}</span>
                <span className="mt-0.5 block font-label text-[10px] uppercase tracking-wider text-outline">
                  {entry.author} · {entry.lines.length} lines
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="practice-title" className="card p-4 sm:p-6">
        <p className="eyebrow">
          {passage.author} · {passage.title}
        </p>
        <h2 id="practice-title" className="mt-1 font-headline text-2xl">
          Next verse
        </h2>

        <ol aria-label="Lines shown so far" className="mt-4 space-y-1.5 font-body text-base leading-relaxed sm:text-lg">
          {passage.lines.slice(0, lineIndex).map((line, index) => (
            <li key={`${line}-${index}`} className={index === lineIndex - 1 ? "text-parchment" : "text-faded"}>
              {line}
            </li>
          ))}
        </ol>

        {complete ? (
          <div className="mt-6 space-y-3 border-t border-outline-quiet/50 pt-5">
            <p className="font-headline text-xl">Poem complete</p>
            <p className="font-body text-sm text-faded">
              You worked through every line in this excerpt.
            </p>
            <button type="button" onClick={restart} className="btn-primary">
              Practise again
            </button>
          </div>
        ) : (
          <form onSubmit={check} className="mt-5 space-y-3 border-t border-outline-quiet/50 pt-5">
            <label htmlFor="next-line" className="block font-label text-xs uppercase tracking-wider text-faded">
              What comes next?
            </label>
            <textarea
              id="next-line"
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
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="btn-secondary"
              >
                Show answer
              </button>
              {revealed && (
                <button type="button" onClick={next} className="btn-ghost">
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
          {passage.author}
          {passage.translation ? ` · translated by ${passage.translation} (${passage.translationYear})` : ""}
          {" · "}source: {passage.sourceRef} · public domain
        </p>
      </section>
    </div>
  );
}
