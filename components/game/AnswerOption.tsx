import { LETTERS } from "@/lib/game/constants";

type OptionState = "neutral" | "correct" | "wrong" | "selected";

const tones: Record<OptionState, string> = {
  neutral: "outline-outline-quiet bg-desk hover:bg-wood",
  correct: "outline-gold bg-gold-leaf/10",
  wrong: "outline-rose bg-rose-container/20",
  selected: "outline-gold-leaf bg-wood",
};

const glyphs: Record<OptionState, string> = {
  neutral: "›",
  selected: "›",
  correct: "✓",
  wrong: "✗",
};

export function AnswerOption({
  index,
  label,
  state,
  removed,
  onSelect,
}: {
  index: number;
  label: string;
  state: OptionState;
  removed: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      disabled={removed || state === "correct" || state === "wrong"}
      onClick={onSelect}
      aria-pressed={state === "selected"}
      className={`flex min-h-[56px] w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left font-body text-base text-parchment outline outline-1 transition-colors focus-visible:outline-2 focus-visible:outline-gold disabled:cursor-not-allowed ${tones[state]} ${removed ? "line-through opacity-40" : ""}`}
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-wood font-label text-xs text-gold">
        {LETTERS[index]}
      </span>
      <span className="flex-1">{label}</span>
      <span
        aria-hidden="true"
        className={`font-label text-base ${
          state === "correct" ? "text-gold" : state === "wrong" ? "text-rose" : "text-outline"
        }`}
      >
        {glyphs[state]}
      </span>
    </button>
  );
}
