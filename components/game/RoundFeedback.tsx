"use client";

import { useState } from "react";

type Verdict = "fair" | "obscure";

const OPTIONS: { verdict: Verdict; label: string }[] = [
  { verdict: "fair", label: "Fair round" },
  { verdict: "obscure", label: "Too obscure" },
];

/**
 * ADR-0025 analytics loop: an optional, unscored vote on the reveal.
 * Fire-and-forget; a failed request never interrupts play.
 */
export function RoundFeedback({
  scenarioId,
  roundId,
  quoteId,
}: {
  scenarioId: string;
  roundId: string;
  quoteId: string;
}) {
  const [sent, setSent] = useState<Verdict | null>(null);

  function send(verdict: Verdict) {
    if (sent) return;
    setSent(verdict);
    void fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scenarioId, roundId, quoteId, verdict }),
    }).catch(() => {
      // The vote is best-effort; the round continues either way.
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      {sent ? (
        <p className="font-label text-[10px] uppercase tracking-wider text-outline">
          Noted.{" "}
          {sent === "fair" ? "The shelf is pleased." : "The shelf will take a second look."}
        </p>
      ) : (
        <>
          <span className="font-label text-[10px] uppercase tracking-wider text-outline">
            Was this round fair?
          </span>
          {OPTIONS.map((option) => (
            <button
              key={option.verdict}
              type="button"
              onClick={() => send(option.verdict)}
              className="rounded-full bg-wood px-2.5 py-1 font-label text-[10px] text-faded hover:text-gold"
            >
              {option.label}
            </button>
          ))}
        </>
      )}
      <span aria-live="polite" className="sr-only">
        {sent ? `Feedback recorded: ${sent}` : ""}
      </span>
    </div>
  );
}
