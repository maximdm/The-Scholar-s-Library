"use client";

import { useEffect, useRef, useState } from "react";
import type { ScenarioDef } from "@/lib/content/types";
import type { QuizSummary, RoundView } from "@/lib/game/types";
import { loadProgress } from "@/lib/progress/storage";
import {
  applyReviewOutcomes,
  currentDailyStreak,
  recordDailyChallenge,
  type ProgressRecord,
  type ReviewOutcome,
} from "@/lib/progress/types";
import { dailyChallengePath } from "@/lib/content/daily-challenge";
import { QuizRound } from "./QuizRound";
import { ShareResultButton } from "./ShareResultButton";

function outcomesFromSummary(summary: QuizSummary): ReviewOutcome[] {
  const byId = new Map(summary.rounds.map((round) => [round.roundId, round]));
  const outcomes: ReviewOutcome[] = [];
  for (const result of summary.results) {
    const round = byId.get(result.roundId);
    if (round && (!round.kind || round.kind === "identify-speaker")) {
      outcomes.push({ quoteId: round.quoteId, correct: result.correct, hintUsed: result.hintUsed });
    }
  }
  return outcomes;
}

/**
 * The playable daily challenge (ADR-0027): five seeded rounds, finished once
 * per day for the streak; replays are practice and record nothing further.
 */
export function DailyChallenge({
  scenario,
  rounds,
  dateKey,
}: {
  scenario: ScenarioDef;
  rounds: RoundView[];
  dateKey: string;
}) {
  const [started, setStarted] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [summary, setSummary] = useState<QuizSummary | null>(null);
  const [streak, setStreak] = useState<number | null>(null);
  const [alreadyDone, setAlreadyDone] = useState(false);
  const recordedRef = useRef(false);

  useEffect(() => {
    const progress = loadProgress();
    if (progress?.daily.completedOn === dateKey) {
      setAlreadyDone(true);
      recordedRef.current = true;
    }
    setStreak(progress ? currentDailyStreak(progress, dateKey) : 0);
  }, [dateKey]);

  function persist(progress: ProgressRecord, result: QuizSummary) {
    if (recordedRef.current) return progress;
    recordedRef.current = true;
    return recordDailyChallenge(applyReviewOutcomes(progress, outcomesFromSummary(result), dateKey), dateKey);
  }

  function handleFinished(result: QuizSummary) {
    setSummary(result);
    const progress = loadProgress();
    if (progress) setStreak(currentDailyStreak(progress, dateKey));
  }

  if (summary) {
    const correct = summary.results.filter((result) => result.correct).length;
    const shareText = `Today's Challenge (${dateKey}): ${summary.stars}/3 stars · ${correct}/5 correct · ${summary.score} pts — The Scholar's Library`;
    return (
      <section className="card mx-auto max-w-3xl space-y-3 p-6 text-center" aria-label="Daily challenge result">
        <p className="eyebrow">Challenge complete</p>
        <p className="font-headline text-4xl tracking-widest text-gold" aria-label={`${summary.stars} of 3 stars`}>
          {"★".repeat(summary.stars)}
          <span className="text-wood">{"★".repeat(3 - summary.stars)}</span>
        </p>
        <p className="font-body text-faded">
          {correct} of 5 correct · {summary.score} points
          {streak !== null && streak > 0 ? ` · day ${streak} of your streak` : ""}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <ShareResultButton text={shareText} path={dailyChallengePath(dateKey)} />
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              setSummary(null);
              setAttempt((value) => value + 1);
            }}
          >
            Practise again (not recorded)
          </button>
          <a href="#daily-quote" className="btn-secondary px-5 py-2.5 text-xs">
            Read today&apos;s quote
          </a>
        </div>
      </section>
    );
  }

  if (!started) {
    return (
      <section className="card mx-auto max-w-3xl space-y-3 p-6 text-center" aria-label="Daily challenge">
        <p className="eyebrow">Today&apos;s challenge · 5 rounds · about 2 minutes</p>
        <h2 className="font-headline text-2xl">Same five questions for everyone today</h2>
        <p className="mx-auto max-w-xl font-body text-sm leading-relaxed text-faded">
          Four lines to attribute and one forgery to spot. Finishing it — not just visiting — is
          what keeps the streak.
        </p>
        <button type="button" className="btn-primary" onClick={() => setStarted(true)}>
          {alreadyDone ? "Practise today's challenge" : "Start today's challenge"}
        </button>
        {alreadyDone && (
          <p className="font-label text-xs text-outline">Already completed today — practice anyway, nothing else will be recorded.</p>
        )}
      </section>
    );
  }

  return (
    <QuizRound
      key={attempt}
      scenario={scenario}
      rounds={rounds}
      onFinished={handleFinished}
      timed
      persistSummary={persist}
    />
  );
}
