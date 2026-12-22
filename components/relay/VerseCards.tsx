"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import distractors from "@/content/poems/distractors.json";
import { poemManifest } from "@/content/poems/manifest";
import { loadPoem } from "@/lib/poems/load";
import type { Poem } from "@/lib/poems/types";
import { useFocusMode } from "@/lib/relay/useFocusMode";
import {
  accuracyPercent,
  autoAdvanceDelay,
  buildVerseOptions,
  classifyOption,
  currentStreak,
  mashupText,
  mashupTitle,
  trailWindow,
  type MashupEntry,
  type VerseChoice,
  type VerseOption,
} from "@/lib/poetry/verses";
import { FocusToggle } from "./FocusToggle";

const CARD_LETTERS = ["A", "B", "C", "D", "E"];

const CHOICE_TEXT: Record<VerseChoice, string> = {
  "right-place": "Right place: that is the next line.",
  "right-poem": "Right poem, wrong place.",
  "wrong-poem": "Wrong poem.",
};

const CHOICE_TONE: Record<VerseChoice, string> = {
  "right-place": "text-green",
  "right-poem": "text-gold",
  "wrong-poem": "text-rose",
};

/** Faint traffic-light tint for the lines already chosen. */
const CHOICE_TINT: Record<VerseChoice, string> = {
  "right-place": "bg-green-container/50",
  "right-poem": "bg-sand",
  "wrong-poem": "bg-rose-container/50",
};

/** Reveals a verse character by character; reduced-motion readers get it at once. */
function TypedVerse({ text, active }: { text: string; active: boolean }) {
  const [visible, setVisible] = useState(active ? 0 : text.length);

  useEffect(() => {
    if (!active) {
      setVisible(text.length);
      return;
    }
    const reduce =
      typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setVisible(text.length);
      return;
    }
    if (visible >= text.length) return;
    const timer = window.setTimeout(
      () => setVisible((current) => Math.min(current + 1, text.length)),
      18,
    );
    return () => window.clearTimeout(timer);
  }, [active, text, visible]);

  const typing = active && visible < text.length;

  return (
    <>
      <span aria-hidden="true">
        {text.slice(0, visible)}
        {typing && <span className="ml-0.5 inline-block w-[0.5ch] animate-pulse">▌</span>}
      </span>
      <span className="sr-only">{text}</span>
    </>
  );
}

/** A missed line toggles in place between the player's verse and the real one. */
function TrailLine({ entry, isLatest }: { entry: MashupEntry; isLatest: boolean }) {
  const [showReal, setShowReal] = useState(false);

  if (entry.choice === "right-place") {
    return <TypedVerse text={entry.text} active={isLatest} />;
  }

  return (
    <button
      type="button"
      onClick={() => setShowReal((value) => !value)}
      aria-pressed={showReal}
      aria-label={
        showReal
          ? `The real line: ${entry.correctText}. Activate to show your line`
          : `Your line: ${entry.text}. Activate to show the real line`
      }
      className="w-full text-left"
    >
      {showReal ? (
        <span className="verse-enter italic text-outline">{entry.correctText}</span>
      ) : (
        <TypedVerse text={entry.text} active={isLatest} />
      )}
      <span className="ml-2 font-label text-[9px] uppercase tracking-wider text-outline">
        {showReal ? "your line ↺" : "real line ↺"}
      </span>
    </button>
  );
}

export function VerseCards({
  initialPoemId,
  hideWorkPicker = false,
}: {
  initialPoemId?: string;
  hideWorkPicker?: boolean;
} = {}) {
  const { focus, setFocus } = useFocusMode();
  const [poemId, setPoemId] = useState<string | null>(null);
  const [poem, setPoem] = useState<Poem | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sectionIndex, setSectionIndex] = useState(0);
  const [lineIndex, setLineIndex] = useState(1);
  const [selected, setSelected] = useState<VerseOption | null>(null);
  const [entries, setEntries] = useState<MashupEntry[]>([]);
  const [finished, setFinished] = useState(false);
  const [copied, setCopied] = useState(false);
  const [variant, setVariant] = useState<"mine" | "original">("mine");
  const [showAll, setShowAll] = useState(false);
  const trailRef = useRef<HTMLOListElement | null>(null);

  const section = poem?.sections[sectionIndex];
  const total = section?.lines.length ?? 0;
  const correctLine = section && lineIndex < total ? section.lines[lineIndex] : null;

  const options = useMemo(() => {
    if (!poem || !section || !correctLine) return [];
    return buildVerseOptions({
      poemId: poem.id,
      poemTitle: poem.title,
      sectionId: section.id,
      lineIndex,
      correctLine,
      samePoemLines: poem.sections.flatMap((entry) => entry.lines),
      otherPoems: distractors.filter((entry) => entry.poemId !== poem.id),
    });
  }, [poem, section, correctLine, lineIndex]);

  const correctCount = entries.filter((entry) => entry.choice === "right-place").length;
  const accuracy = accuracyPercent(correctCount, entries.length);
  const title = poem ? mashupTitle(poem.title, accuracy) : "Mashup";
  const savedText = mashupText({ title, accuracy, entries });
  const streak = currentStreak(entries);
  const trail = trailWindow(entries, 5, showAll);
  const latest = entries[entries.length - 1];

  useEffect(() => {
    const list = trailRef.current;
    if (!list?.scrollTo) return;
    const reduce =
      typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({ top: list.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [entries.length, showAll]);

  // Keep the flow going: the verdict gets a beat, then the next line starts.
  useEffect(() => {
    if (!selected) return;
    const timer = window.setTimeout(next, autoAdvanceDelay(selected.text));
    return () => window.clearTimeout(timer);
    // `next` closes over the round that produced `selected`, so `selected` is the trigger.
  }, [selected]);

  function resetRound() {
    setLineIndex(1);
    setSelected(null);
    setEntries([]);
    setFinished(false);
    setCopied(false);
    setShowAll(false);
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
      resetRound();
    } catch {
      setError("That text could not be loaded. Try again.");
    } finally {
      setLoading(false);
    }
  }

  function chooseSection(index: number) {
    setSectionIndex(index);
    resetRound();
  }

  function choose(option: VerseOption) {
    if (selected || !poem) return;
    const choice = classifyOption(option, poem.id);
    setSelected(option);
    setEntries((previous) => [
      ...previous,
      {
        text: option.text,
        correctText: correctLine ?? "",
        poemId: option.poemId,
        poemTitle: option.poemTitle,
        choice,
      },
    ]);
  }

  function next() {
    if (!section) return;
    if (lineIndex + 1 >= section.lines.length) {
      setFinished(true);
      return;
    }
    setLineIndex((index) => index + 1);
    setSelected(null);
  }

  function nextSection() {
    if (!poem) return;
    setSectionIndex((index) => Math.min(poem.sections.length - 1, index + 1));
    resetRound();
  }

  // Embedded use (Library full-poems page): load the preselected work once.
  useEffect(() => {
    if (initialPoemId && !poemId) void choosePoem(initialPoemId);
    // choosePoem is recreated each render; poemId/initialPoemId are the triggers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPoemId, poemId]);

  function downloadMashup() {
    if (!poem) return;
    const blob = new Blob([savedText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${poem.id}-mashup.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function copyMashup() {
    try {
      await navigator.clipboard.writeText(savedText);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-4">
      {!hideWorkPicker && (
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
      )}

      {poem && section && (
        <section
          aria-labelledby="verse-round-title"
          className={
            focus
              ? "fixed inset-0 z-40 flex flex-col overflow-hidden overscroll-contain bg-ink p-4 pb-8 md:static md:z-auto md:block md:overflow-visible md:bg-transparent md:p-0"
              : "card p-4 sm:p-6"
          }
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="eyebrow">
                {poem.author} · {poem.title}
              </p>
              <h2 id="verse-round-title" className="mt-1 font-headline text-2xl">
                {section.title}
              </h2>
            </div>
            <div className="flex items-end gap-2">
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
              <FocusToggle focus={focus} onToggle={() => setFocus((value) => !value)} />
            </div>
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
              {entries.length} answered · {accuracy}% accuracy
            </span>
          </div>

          {finished ? (
            <div className={`mt-5 space-y-4 border-t border-outline-quiet/50 pt-5 ${focus ? "min-h-0 flex-1 overflow-y-auto overscroll-contain" : ""}`}>
              <div>
                <p className="eyebrow">Rounds complete</p>
                <h3 className="mt-1 font-headline text-2xl">{title}</h3>
                <p className="font-body text-sm text-faded">
                  Accuracy {accuracy}% · {correctCount} of {entries.length} lines in the right place.
                </p>
              </div>

              <ol
                aria-label="Your mashup"
                className="max-h-64 space-y-1.5 overflow-y-auto rounded-lg bg-ink-deep p-4 font-body text-sm"
              >
                {entries.map((entry, index) => (
                  <li key={`${entry.text}-${index}`} className="text-parchment">
                    {entry.text}
                    {entry.choice !== "right-place" && entry.correctText && (
                      <span className="italic text-outline"> ({entry.correctText})</span>
                    )}
                  </li>
                ))}
              </ol>

              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={downloadMashup} className="btn-primary">
                  Save mashup
                </button>
                <button type="button" onClick={() => void copyMashup()} className="btn-secondary">
                  {copied ? "Copied!" : "Copy"}
                </button>
                {sectionIndex < poem.sections.length - 1 && (
                  <button type="button" onClick={nextSection} className="btn-ghost">
                    Next section →
                  </button>
                )}
                <button type="button" onClick={resetRound} className="btn-ghost">
                  Try again
                </button>
              </div>
            </div>
          ) : (
            <div className={`mt-5 space-y-3 border-t border-outline-quiet/50 pt-5 ${focus ? "flex min-h-0 flex-1 flex-col" : ""}`}>
              <div className={`space-y-2 ${focus ? "shrink-0" : ""}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div role="group" aria-label="Poem variant" className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      aria-pressed={variant === "mine"}
                      onClick={() => setVariant("mine")}
                      className={`rounded-full px-3 py-1 font-label text-[11px] transition-colors ${
                        variant === "mine"
                          ? "bg-gold-leaf text-ink-on-gold"
                          : "bg-wood text-faded hover:text-gold"
                      }`}
                    >
                      Your version
                    </button>
                    <button
                      type="button"
                      aria-pressed={variant === "original"}
                      onClick={() => setVariant("original")}
                      className={`rounded-full px-3 py-1 font-label text-[11px] transition-colors ${
                        variant === "original"
                          ? "bg-gold-leaf text-ink-on-gold"
                          : "bg-wood text-faded hover:text-gold"
                      }`}
                    >
                      Original
                    </button>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => void copyMashup()}
                      disabled={entries.length === 0}
                      className="rounded-full bg-wood px-3 py-1 font-label text-[11px] text-faded hover:text-gold disabled:opacity-40"
                    >
                      {copied ? "Copied!" : "Copy"}
                    </button>
                    <button
                      type="button"
                      onClick={downloadMashup}
                      disabled={entries.length === 0}
                      className="rounded-full bg-wood px-3 py-1 font-label text-[11px] text-faded hover:text-gold disabled:opacity-40"
                    >
                      Save
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <p className="font-label text-[10px] uppercase tracking-wider text-outline">
                    {variant === "mine" ? "Your poem so far" : "The original so far"}
                  </p>
                  {variant === "mine" && entries.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setShowAll((value) => !value)}
                      className="font-label text-[10px] text-gold hover:underline"
                    >
                      {showAll ? "Show last 5" : `Show all ${entries.length}`}
                    </button>
                  )}
                </div>

                {variant === "mine" && streak >= 2 && (
                  <p className="font-label text-[10px] text-green">
                    {streak} in a row in the right place
                  </p>
                )}

                <div className="relative drop-shadow-sm">
                  <div
                    aria-hidden="true"
                    className="torn-paper-back absolute inset-0 translate-x-1 translate-y-1 bg-wood"
                  />
                  <ol
                    ref={trailRef}
                    aria-label={variant === "mine" ? "Your version so far" : "The original so far"}
                    className={`torn-paper relative space-y-1 bg-desk p-4 font-body leading-relaxed sm:p-5 sm:text-lg ${
                      focus ? "text-lg" : "text-base"
                    } ${variant === "original" || showAll || focus ? "max-h-56 overflow-y-auto" : ""}`}
                  >
                  {variant === "mine" ? (
                    <>
                      <li className="text-faded">{section.lines[0]}</li>
                      {trail.visible.map((entry, index) => {
                        const absolute = entries.length - trail.visible.length + index;
                        const isLatest = absolute === entries.length - 1;
                        return (
                          <li
                            key={`mine-${absolute}`}
                            className={`rounded px-1 ${CHOICE_TINT[entry.choice]} ${
                              isLatest ? "verse-enter" : ""
                            }`}
                          >
                            <TrailLine entry={entry} isLatest={isLatest} />
                          </li>
                        );
                      })}
                    </>
                  ) : (
                    section.lines
                      .slice(0, lineIndex + (selected ? 1 : 0))
                      .map((line, index, list) => (
                        <li
                          key={`original-${index}`}
                          className={index === list.length - 1 ? "text-parchment" : "text-faded"}
                        >
                          {line}
                        </li>
                      ))
                  )}
                  </ol>
                </div>

                <p className="sr-only" aria-live="polite">
                  {latest ? `${latest.text}. ${CHOICE_TEXT[latest.choice]}` : ""}
                </p>

                <p className={`font-label text-[10px] text-outline ${focus ? "hidden" : ""}`}>
                  {variant === "mine"
                    ? "Your picks so far, tinted green (right place), yellow (right poem) or red (wrong poem). The real line follows a miss in parentheses."
                    : "The poem as translated, up to this point."}
                </p>
              </div>

              <p className="font-label text-xs uppercase tracking-wider text-faded">
                What comes next? Choose a card.
              </p>

              <div
                className={`space-y-2 ${focus ? "min-h-0 flex-1 overflow-y-auto overscroll-contain pb-2 pr-1" : ""}`}
                role="group"
                aria-label="Next line options"
              >
                {options.map((option, index) => {
                  const choice = selected ? classifyOption(option, poem.id) : null;
                  const isSelected = selected?.text === option.text;
                  let tone = "bg-desk text-parchment outline-outline-quiet hover:bg-wood";
                  if (selected) {
                    if (isSelected) {
                      tone =
                        choice === "right-place"
                          ? "bg-green-container text-green outline-green"
                          : choice === "right-poem"
                            ? "bg-sand text-gold outline-gold-leaf"
                            : "bg-rose-container text-rose outline-rose";
                    } else if (option.correct) {
                      tone = "bg-green-container/40 text-green outline-green";
                    } else {
                      tone = "bg-desk text-faded outline-outline-quiet opacity-60";
                    }
                  }
                  return (
                    <button
                      key={`${option.text}-${index}`}
                      type="button"
                      disabled={selected !== null}
                      aria-pressed={isSelected}
                      onClick={() => choose(option)}
                      className={`flex min-h-[52px] w-full items-center gap-3 rounded-lg px-4 py-3 text-left font-body outline outline-1 transition-colors disabled:cursor-default ${focus ? "text-base" : "text-sm"} ${tone}`}
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-wood font-label text-[11px] text-gold">
                        {CARD_LETTERS[index]}
                      </span>
                      <span className="flex-1">{option.text}</span>
                    </button>
                  );
                })}
              </div>

              <div aria-live="polite" className="space-y-2">
                {selected && (
                  <p className={`font-label text-xs ${CHOICE_TONE[classifyOption(selected, poem.id)]}`}>
                    {CHOICE_TEXT[classifyOption(selected, poem.id)]}
                  </p>
                )}
              </div>

              {entries.length > 0 && !selected && (
                <button
                  type="button"
                  onClick={() => setFinished(true)}
                  className="font-label text-xs text-outline hover:text-gold"
                >
                  Finish now and save the mashup
                </button>
              )}
            </div>
          )}

          <p className="mt-5 font-label text-[10px] leading-relaxed text-outline">
            {poem.translator
              ? `Translated by ${poem.translator}${poem.translationYear ? ` (${poem.translationYear})` : ""} · `
              : poem.language
                ? `${poem.language} original · `
                : ""}
            source: {poem.sourceRef} · public domain
          </p>
        </section>
      )}
    </div>
  );
}
