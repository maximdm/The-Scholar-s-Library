"use client";

/** Enters or leaves the mobile-only focus view. Hidden from md up. */
export function FocusToggle({ focus, onToggle }: { focus: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={focus}
      onClick={onToggle}
      className="rounded-full bg-wood px-3 py-1 font-label text-[11px] text-faded transition-colors hover:text-gold md:hidden"
    >
      {focus ? "✕ Exit focus" : "⛶ Focus verse"}
    </button>
  );
}
