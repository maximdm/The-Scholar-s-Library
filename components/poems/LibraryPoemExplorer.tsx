"use client";

import { useEffect, useState } from "react";
import { poemManifest } from "@/content/poems/manifest";
import { loadPoem } from "@/lib/poems/load";
import type { Poem } from "@/lib/poems/types";
import { VerseCards } from "@/components/relay/VerseCards";

type Mode = "read" | "play";

/**
 * Full poems inside the Library: read a whole section, or play the same
 * next-verse rounds Verses offers — without leaving the Library surface.
 * Texts lazy-load through the same loaders Verses uses.
 */
export function LibraryPoemExplorer({ initialPoemId }: { initialPoemId?: string }) {
  const fallbackId = poemManifest[0]?.id ?? "";
  const [poemId, setPoemId] = useState(() =>
    initialPoemId && poemManifest.some((entry) => entry.id === initialPoemId) ? initialPoemId : fallbackId,
  );
  const [poem, setPoem] = useState<Poem | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sectionIndex, setSectionIndex] = useState(0);
  const [mode, setMode] = useState<Mode>("read");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setPoem(null);
    loadPoem(poemId)
      .then((loaded) => {
        if (cancelled) return;
        if (!loaded) throw new Error("missing poem");
        setPoem(loaded);
        setSectionIndex(0);
      })
      .catch(() => {
        if (!cancelled) setError("That text could not be loaded. Try another work.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [poemId]);

  const entry = poemManifest.find((candidate) => candidate.id === poemId);
  const section = poem?.sections[sectionIndex];

  return (
    <div className="space-y-4">
      <section aria-labelledby="full-poems-list" className="card p-4 sm:p-5">
        <h2 id="full-poems-list" className="font-label text-[11px] uppercase tracking-wider text-gold">
          Choose a poem
        </h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {poemManifest.map((candidate) => (
            <li key={candidate.id}>
              <button
                type="button"
                aria-pressed={candidate.id === poemId}
                onClick={() => setPoemId(candidate.id)}
                className={`h-full w-full rounded-lg px-4 py-3 text-left outline outline-1 transition-colors ${
                  candidate.id === poemId
                    ? "bg-sand-container outline-gold-leaf"
                    : "bg-desk outline-outline-quiet hover:bg-wood"
                }`}
              >
                <span className="block font-headline text-sm text-parchment">{candidate.title}</span>
                <span className="mt-0.5 block font-label text-[10px] uppercase tracking-wider text-outline">
                  {candidate.author}
                  {candidate.translator ? ` · tr. ${candidate.translator}` : ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Poem mode">
        <button
          type="button"
          aria-pressed={mode === "read"}
          onClick={() => setMode("read")}
          className={`rounded-full px-4 py-2 font-label text-xs transition-colors ${
            mode === "read" ? "bg-gold-leaf text-ink-on-gold" : "bg-wood text-faded hover:text-gold"
          }`}
        >
          Read the full text
        </button>
        <button
          type="button"
          aria-pressed={mode === "play"}
          onClick={() => setMode("play")}
          className={`rounded-full px-4 py-2 font-label text-xs transition-colors ${
            mode === "play" ? "bg-gold-leaf text-ink-on-gold" : "bg-wood text-faded hover:text-gold"
          }`}
        >
          Play next-verse rounds
        </button>
      </div>

      {mode === "play" ? (
        <VerseCards key={poemId} initialPoemId={poemId} hideWorkPicker />
      ) : (
        <section aria-label={section ? `${poem?.title} — ${section.title}` : "Poem text"} className="sheet p-4 sm:p-6">
          {loading && <p className="font-body text-sm text-faded">Loading the text…</p>}
          {error && <p className="font-body text-sm text-rose" role="alert">{error}</p>}
          {poem && section && (
            <>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="eyebrow">
                    {poem.author}
                    {poem.translator ? ` · translated by ${poem.translator}${poem.translationYear ? ` (${poem.translationYear})` : ""}` : ""}
                  </p>
                  <h2 className="mt-1 font-headline text-2xl">{poem.title}</h2>
                  <p className="font-body text-sm text-faded">{section.title} · {section.lines.length} lines</p>
                </div>
                <label className="font-label text-[10px] uppercase tracking-wider text-outline">
                  Section
                  <select
                    value={sectionIndex}
                    onChange={(event) => setSectionIndex(Number(event.target.value))}
                    className="mt-1 block max-w-[16rem] rounded-lg bg-ink-deep px-3 py-2 font-label text-xs normal-case tracking-normal text-parchment outline outline-1 outline-outline-quiet focus:outline-gold"
                  >
                    {poem.sections.map((candidate, index) => (
                      <option key={candidate.id} value={index}>
                        {candidate.title} · {candidate.lines.length} lines
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <ol aria-label={`${section.title} lines`} className="mt-5 space-y-1 font-body text-base leading-relaxed text-parchment sm:text-lg">
                {section.lines.map((line, index) => (
                  <li key={`${section.id}-${index}`} className="flex gap-3">
                    <span aria-hidden="true" className="w-8 shrink-0 text-right font-label text-[10px] leading-[2] text-outline">
                      {index + 1}
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-5 font-label text-[10px] leading-relaxed text-outline">
                source: {poem.sourceRef} · public domain
                {entry ? ` · ${entry.title} in the Library's full-poem shelf` : ""}
              </p>
            </>
          )}
        </section>
      )}
    </div>
  );
}
