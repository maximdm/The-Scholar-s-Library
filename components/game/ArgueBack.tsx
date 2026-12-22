"use client";

import { useEffect, useState } from "react";
import { loadProgress, saveProgress } from "@/lib/progress/storage";
import { recordReflection } from "@/lib/progress/types";

type Stance = "agree" | "disagree" | "unsure" | "";

const STANCES: Array<{ value: Exclude<Stance, "">; label: string }> = [
  { value: "agree", label: "Agree" },
  { value: "disagree", label: "Disagree" },
  { value: "unsure", label: "Unsure" },
];

/**
 * "Argue back" (ADR-0027): a private, saved reaction to the line. The stance is
 * folded into the stored note's prefix so the reflection record stays a plain
 * string map. Saving an empty note clears it.
 */
export function ArgueBack({ quoteId }: { quoteId: string }) {
  const [stance, setStance] = useState<Stance>("");
  const [text, setText] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const stored = loadProgress()?.reflections[quoteId] ?? "";
    const match = stored.match(/^(agree|disagree|unsure):\s*/);
    if (match) {
      setStance(match[1] as Stance);
      setText(stored.slice(match[0].length));
    } else {
      setText(stored);
    }
    setLoaded(true);
  }, [quoteId]);

  function save() {
    const progress = loadProgress();
    if (!progress) return;
    const composed = stance ? `${stance}: ${text}` : text;
    saveProgress(recordReflection(progress, quoteId, composed));
    setSaved(true);
  }

  if (!loaded) return null;

  const hasNote = Boolean(text.trim()) || Boolean(stance);

  return (
    <details className="group pt-1">
      <summary className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-wood px-2.5 py-1 font-label text-[10px] uppercase tracking-wider text-gold hover:text-gold-leaf">
        Argue back{hasNote ? " · note saved" : ""}
        <span aria-hidden="true" className="text-outline group-open:hidden">+</span>
      </summary>
      <div className="mt-2 space-y-2">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Your stance on this line">
          {STANCES.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={stance === option.value}
              onClick={() => setStance(stance === option.value ? "" : option.value)}
              className={`rounded-full px-2.5 py-1 font-label text-[11px] transition-colors ${
                stance === option.value
                  ? "bg-gold-leaf text-ink-on-gold"
                  : "bg-wood text-faded hover:text-gold"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <label htmlFor={`argue-back-${quoteId}`} className="sr-only">
          Your note on this line
        </label>
        <textarea
          id={`argue-back-${quoteId}`}
          value={text}
          maxLength={480}
          rows={2}
          onChange={(event) => {
            setText(event.target.value);
            setSaved(false);
          }}
          placeholder="Where does this argument hold — and where does it leak?"
          className="w-full rounded-lg bg-ink-deep px-3 py-2 font-body text-sm text-parchment outline outline-1 outline-outline-quiet focus:outline-gold"
        />
        <div className="flex items-center gap-2">
          <button type="button" onClick={save} className="btn-ghost">
            Save note
          </button>
          <span aria-live="polite" className="font-label text-[11px] text-outline">
            {saved ? "Saved to your shelf" : ""}
          </span>
        </div>
      </div>
    </details>
  );
}
