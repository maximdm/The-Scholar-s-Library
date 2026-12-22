"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import Link from "next/link";
import type { ScenarioDef } from "@/lib/content/types";
import { createInitialState, DEFAULT_TIME_PER_ROUND_MS, gameReducer } from "@/lib/game/rounds";
import { currentRound, starsFor } from "@/lib/game/types";
import type { QuizSummary, RoundView } from "@/lib/game/types";
import { getOrCreateProgress, saveProgress } from "@/lib/progress/storage";
import { grantUnlocks, recordScenarioResult } from "@/lib/progress/types";
import type { ProgressRecord, ReviewOutcome } from "@/lib/progress/types";
import { ArgueBack } from "./ArgueBack";
import { AnswerOption } from "./AnswerOption";
import { QuoteCard } from "./QuoteCard";
import { RoundFeedback } from "./RoundFeedback";

/** Clues of a clue-ladder round reveal one at a time. */
const CLUE_INTERVAL_MS = 5_000;

/** Dry, never aimed at the player. Indexed by completed-round count so it is stable. */
/**
 * Dry, never aimed at the player. Keyed by campaign so the shade fits the era;
 * the fallback bucket keeps the original voice for unlisted campaigns.
 */
const RETORTS: Record<string, string[]> = {
  "ancient-greece": [
    "The oracle is silent on this one.",
    "Delphi has heard worse, but not today.",
    "A heroic guess; the fragments decline it.",
  ],
  rome: [
    "Rome forgives; the archive does not.",
    "Even the augurs would ask for a second bird.",
    "The Senate notes your guess and moves on.",
  ],
  "asian-thought": [
    "A bold step on the bridge; wrong plank, though.",
    "The pond stays clear; the guess does not.",
    "Three teachings, and this fits none of them.",
  ],
  "dark-ages-bright-thought": [
    "The scribe drops his quill in disbelief.",
    "Somewhere in a scriptorium, a margin fills with objections.",
    "The glossators will argue about this one for centuries.",
  ],
  "renaissance-reformation": [
    "The printing press will not print this guess.",
    "A fine humanist flourish with the wrong signature.",
    "The perspectivists would at least have drawn it correctly.",
  ],
  "enlightenment-salon": [
    "The Encyclopedia lists many errors; yours is now one of them.",
    "The salon raises an eyebrow behind its fan.",
    "Reason declines to shake hands with this one.",
  ],
  "long-nineteenth-century": [
    "History will not absolve this attribution.",
    "The dialectic trips over this guess.",
    "A suspicion too far, even for the masters.",
  ],
  "twentieth-century": [
    "The seminar falls silent.",
    "The linguistic turn takes a wrong corner here.",
    "This attribution fails its own language game.",
  ],
  "contemporary-global": [
    "The whole globe winces, politely.",
    "Several traditions object at once.",
    "A fine synthesis of everything except the answer.",
  ],
  "women-in-the-library": [
    "The forgotten shelf remembers its own names.",
    "History misplaced her once already; do not help it.",
    "The city of ladies closes its gates to this guess.",
  ],
  "philosophy-in-literature": [
    "The novel would have written it better.",
    "A stage direction gone astray.",
    "The narrator doubts; so should you.",
  ],
  "ways-of-knowing": [
    "Even the sceptics suspend judgement on this, and not kindly.",
    "The tribunal of experience returns a verdict of no.",
    "Doubt is the first step; this guess is the second, backwards.",
  ],
};

const DEFAULT_RETORTS = [
  "A noble guess. The shelf disagrees.",
  "Wrong century, right instinct.",
  "A bold attribution. The footnote objects.",
  "Close. History has notes.",
  "The librarian raises one eyebrow.",
  "The margin notes disagree, politely.",
];

export function QuizRound({
  scenario,
  rounds,
  onFinished,
  paused = false,
  timed = true,
  persistSummary,
}: {
  scenario: ScenarioDef;
  rounds: RoundView[];
  onFinished: (summary: QuizSummary) => void;
  /** Holds the round clock (e.g. while the first-run tutorial is open). */
  paused?: boolean;
  /** Study mode: the clock runs for clues/scoring but never times a round out. */
  timed?: boolean;
  /**
   * Custom persistence for non-scenario sessions (daily challenge, review):
   * transforms the loaded record instead of the default scenario result.
   */
  persistSummary?: (progress: ProgressRecord, summary: QuizSummary) => ProgressRecord;
}) {
  const [state, dispatch] = useReducer(gameReducer, rounds, (r) =>
    createInitialState(r, scenario.hintTokens),
  );
  const [remaining, setRemaining] = useState(DEFAULT_TIME_PER_ROUND_MS);
  const [pending, setPending] = useState<number | null>(null);
  const startedAt = useRef(0);
  const onFinishedRef = useRef(onFinished);
  const persistRef = useRef(persistSummary);
  const round = currentRound(state);
  const stars = starsFor(state.score, state.rounds);
  const revealed = state.phase === "revealed";

  // Keep the latest callbacks without making them effect dependencies.
  useEffect(() => {
    onFinishedRef.current = onFinished;
    persistRef.current = persistSummary;
  });

  useEffect(() => {
    if (paused || state.phase !== "answering" || !round) return;
    startedAt.current = Date.now();
    setRemaining(DEFAULT_TIME_PER_ROUND_MS);
    const id = window.setInterval(() => {
      const elapsed = Date.now() - startedAt.current;
      setRemaining(Math.max(0, DEFAULT_TIME_PER_ROUND_MS - elapsed));
      if (elapsed >= DEFAULT_TIME_PER_ROUND_MS) {
        window.clearInterval(id);
        if (timed) dispatch({ type: "ROUND_TIMEOUT", roundId: round.roundId });
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [paused, timed, state.phase, state.currentIndex, round]);

  // A new round or a reveal clears any pending selection.
  useEffect(() => {
    setPending(null);
  }, [state.currentIndex, state.phase]);

  // A hint that removes the pending option must not leave it selected.
  useEffect(() => {
    if (pending !== null && state.hintRemovedOptions.includes(pending)) setPending(null);
  }, [state.hintRemovedOptions, pending]);

  // Persist progress once, when the session finishes (ADR-0016 / ADR-0027).
  useEffect(() => {
    if (state.phase !== "finished") return;
    const byId = new Map(state.rounds.map((entry) => [entry.roundId, entry]));
    const missed: string[] = [];
    const cleared: string[] = [];
    const reviewOutcomes: ReviewOutcome[] = [];
    for (const result of state.results) {
      const entry = byId.get(result.roundId);
      if (result.correct) {
        // Legacy records stored round ids; clear both forms.
        cleared.push(result.roundId);
        if (entry && (!entry.kind || entry.kind === "identify-speaker")) cleared.push(entry.quoteId);
      } else if (entry && (!entry.kind || entry.kind === "identify-speaker")) {
        missed.push(entry.quoteId);
      }
      if (entry && (!entry.kind || entry.kind === "identify-speaker")) {
        reviewOutcomes.push({ quoteId: entry.quoteId, correct: result.correct, hintUsed: result.hintUsed });
      }
    }
    const summary: QuizSummary = {
      stars,
      score: state.score,
      bestStreak: state.bestStreak,
      results: state.results,
      rounds: state.rounds,
    };
    let progress = getOrCreateProgress();
    const custom = persistRef.current;
    if (custom) {
      progress = custom(progress, summary);
    } else {
      progress = recordScenarioResult(progress, scenario.id, {
        stars,
        score: state.score,
        completedRounds: state.results.length,
        missedQuotes: missed,
        clearedQuotes: cleared,
        reviewOutcomes,
      });
      if (stars >= 2) progress = grantUnlocks(progress, scenario.unlocks);
    }
    saveProgress(progress);
    onFinishedRef.current(summary);
  }, [state.phase, state.score, state.results, state.bestStreak, state.rounds, stars, scenario.id, scenario.unlocks]);

  if (!round && state.phase !== "finished") {
    return <p className="font-body text-faded">No rounds available for this scenario yet.</p>;
  }

  if (state.phase === "finished") return null;

  const lastResult = state.results[state.results.length - 1];
  const chosen = revealed ? state.selectedIndex : pending;
  const chosenLabel = chosen !== null ? round?.options[chosen] : undefined;
  const contrast =
    revealed && round && chosen !== null && chosen !== round.correctIndex
      ? round.contrasts?.find((entry) => entry.label === chosenLabel)?.note
      : undefined;
  const retorts = RETORTS[scenario.campaignId] ?? DEFAULT_RETORTS;
  const wrongReply = retorts[state.results.length % retorts.length];
  const cluesShown = round?.clues
    ? Math.min(
        round.clues.length,
        Math.floor((DEFAULT_TIME_PER_ROUND_MS - remaining) / CLUE_INTERVAL_MS),
      )
    : 0;

  function lockAnswer() {
    if (pending === null || !round) return;
    dispatch({
      type: "ANSWER",
      roundId: round.roundId,
      optionIndex: pending,
      elapsedMs: DEFAULT_TIME_PER_ROUND_MS - remaining,
      revealedClues: cluesShown,
    });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center gap-3">
        <Link
          href="/campaign"
          aria-label="Leave scenario"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-wood font-label text-xs text-faded hover:text-gold"
        >
          ✕
        </Link>
        <ol className="flex flex-1 gap-1" aria-label="Round progress">
          {state.rounds.map((r, index) => (
            <li
              key={r.roundId}
              aria-current={index === state.currentIndex ? "step" : undefined}
              className={`h-1.5 flex-1 rounded-full ${
                index < state.currentIndex ? "bg-gold-leaf" : index === state.currentIndex ? "bg-gold" : "bg-wood"
              }`}
            />
          ))}
        </ol>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            disabled={revealed || state.fiftyUsedOnRound || state.hintTokens <= 0}
            onClick={() => round && dispatch({ type: "USE_HINT", roundId: round.roundId })}
            className="rounded-full bg-wood px-2.5 py-1.5 font-label text-[11px] text-faded hover:text-gold disabled:opacity-40"
          >
            50/50
          </button>
          <button
            type="button"
            disabled={revealed || state.clueUsedOnRound || !round?.hint || state.hintTokens <= 0}
            onClick={() => round && dispatch({ type: "USE_CLUE", roundId: round.roundId })}
            className="rounded-full bg-wood px-2.5 py-1.5 font-label text-[11px] text-faded hover:text-gold disabled:opacity-40"
          >
            Hint
          </button>
          <span className="font-label text-[10px] tabular-nums text-outline">
            <span aria-hidden="true">{state.hintTokens}</span>
            <span className="sr-only">{state.hintTokens} hint tokens left</span>
          </span>
        </div>
      </div>

      <div>
        <div className="flex items-baseline justify-between gap-3 font-label text-xs">
          <p className="truncate text-faded">{scenario.title}</p>
          <p className="shrink-0 text-outline">
            <span className="text-parchment">{state.score}</span> pts ·{" "}
            <span className="text-gold">{state.streak > 0 ? `${state.streak}× and rising` : "0×"}</span> ·{" "}
            <span className="tabular-nums">{timed ? `${Math.ceil(remaining / 1000)}s` : "study mode"}</span>
          </p>
        </div>
        {timed && (
          <div
            className="mt-1.5 h-1 overflow-hidden rounded-full bg-wood"
            role="progressbar"
            aria-label="Time remaining this round"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round((remaining / DEFAULT_TIME_PER_ROUND_MS) * 100)}
          >
            <div
              className={`h-full rounded-full transition-[width] ${remaining < 5_000 ? "bg-rose" : "bg-gold"}`}
              style={{ width: `${(remaining / DEFAULT_TIME_PER_ROUND_MS) * 100}%` }}
            />
          </div>
        )}
      </div>

      <QuoteCard
        text={round!.text}
        prompt={round!.prompt ?? "Who said this?"}
        plain={round!.plain ?? round!.kind === "spot-the-fake"}
      />

      {round!.clues && (
        <ul aria-label="Clues" className="space-y-1.5">
          {(revealed ? round!.clues : round!.clues.slice(0, cluesShown)).map((clue) => (
            <li key={clue} className="animate-fade-in font-label text-xs text-faded">
              <span aria-hidden="true" className="mr-1.5 text-gold">•</span>
              {clue}
            </li>
          ))}
        </ul>
      )}

      {state.revealedHintClues.length > 0 && (
        <ul aria-label="Hints" className="space-y-1.5">
          {state.revealedHintClues.map((hint) => (
            <li
              key={hint}
              className="animate-fade-in rounded-lg bg-blue-container px-3 py-2 font-label text-xs text-blue"
            >
              <span aria-hidden="true" className="mr-1.5 font-semibold">?</span>
              {hint}
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-2.5" role="group" aria-label="Answer options">
        {round!.options.map((label, index) => {
          const isCorrect = index === round!.correctIndex;
          const optionState =
            revealed && isCorrect ? "correct" :
            revealed && chosen === index ? "wrong" :
            !revealed && pending === index ? "selected" : "neutral";
          return (
            <AnswerOption
              key={`${round!.roundId}-${index}`}
              index={index}
              label={label}
              state={optionState}
              removed={state.hintRemovedOptions.includes(index)}
              onSelect={() => setPending(index)}
            />
          );
        })}
      </div>

      <div aria-live="polite">
        {revealed && (
          <section className="card space-y-2 border-l-2 border-l-gold p-5">
            <p className="font-label text-sm font-semibold text-gold">
              {round!.kind === "spot-the-fake"
                ? "A forgery with excellent posture."
                : round!.kind === "source-check"
                  ? lastResult?.correct
                    ? "Source check passed."
                    : "The source has other ideas."
                  : round!.kind && round!.kind !== "identify-speaker"
                    ? "The answer"
                    : lastResult?.correct
                      ? "Correct"
                      : wrongReply}
              {round!.kind !== "spot-the-fake" && <> — {round!.options[round!.correctIndex]}</>}
            </p>
            {round!.caveat && <p className="font-body text-sm leading-relaxed text-faded">{round!.caveat}</p>}
            {round!.sourceFlag && (
              <details className="group">
                <summary className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-wood px-2.5 py-1 font-label text-[10px] uppercase tracking-wider text-gold">
                  {round!.sourceFlag.label}
                  <span aria-hidden="true" className="text-outline group-open:hidden">?</span>
                </summary>
                <p className="mt-1.5 font-label text-[11px] leading-relaxed text-faded">
                  {round!.sourceFlag.note}
                </p>
              </details>
            )}
            {contrast && (
              <p className="font-label text-[11px] leading-relaxed text-faded">
                <span className="text-gold">Near miss:</span> {contrast}
              </p>
            )}
            {round!.takeaway && (
              <p className="font-label text-[11px] leading-relaxed text-parchment">
                <span className="text-gold">In plain English:</span> {round!.takeaway}
              </p>
            )}
            {round!.facts && (
              <p className="font-label text-[11px] leading-relaxed text-faded">{round!.facts}</p>
            )}
            {round!.sourceRef && (
              <p className="font-label text-[11px] text-outline">Source: {round!.sourceRef}</p>
            )}
            {round!.readingHref && (
              <p className="font-label text-xs">
                <Link href={round!.readingHref} className="text-gold hover:underline">
                  Read the 60-second intro: {round!.readingTitle} →
                </Link>
              </p>
            )}
            {(!round!.kind || round!.kind === "identify-speaker") && <ArgueBack quoteId={round!.quoteId} />}
            <RoundFeedback
              scenarioId={scenario.id}
              roundId={round!.roundId}
              quoteId={round!.quoteId}
            />
          </section>
        )}
      </div>

      <div className="sticky bottom-16 z-10 flex items-center justify-between gap-3 rounded-full bg-shelf/95 p-2 pl-4 outline outline-1 outline-outline-quiet backdrop-blur md:bottom-2">
        <button
          type="button"
          disabled={revealed}
          onClick={() => round && dispatch({ type: "SKIP", roundId: round.roundId })}
          className="font-label text-sm text-faded hover:text-gold disabled:opacity-40"
        >
          Skip
        </button>
        {revealed ? (
          <button
            type="button"
            onClick={() => dispatch({ type: "NEXT", roundId: round!.roundId })}
            className="btn-primary"
          >
            Next question
          </button>
        ) : (
          <button type="button" disabled={pending === null} onClick={lockAnswer} className="btn-primary">
            Lock answer
          </button>
        )}
      </div>

      <section aria-label="Collectibles" className="card p-4">
        <p className="font-label text-[11px] uppercase tracking-wider text-gold">Collectibles</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {scenario.collectibles.map((chip, index) => (
            <span
              key={chip}
              className={`rounded-full px-3 py-1 font-label text-xs ${
                index < state.results.length ? "bg-sand-container text-parchment" : "bg-wood text-outline"
              }`}
            >
              {chip}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
