"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { allQuotes, fakeItems } from "@/content/quotes";
import { people } from "@/content/people";
import { buildRounds } from "@/lib/game/build-rounds";
import type { ScenarioDef } from "@/lib/content/types";
import type { QuizSummary, RoundView } from "@/lib/game/types";
import { loadProgress } from "@/lib/progress/storage";
import {
  applyReviewOutcomes,
  dailyKey,
  dueReviewQuoteIds,
  type ProgressRecord,
  type ReviewOutcome,
} from "@/lib/progress/types";
import { QuizRound } from "./QuizRound";

interface Prepared {
  scenario: ScenarioDef;
  rounds: RoundView[];
}

/**
 * A short spaced-repetition session (ADR-0027): up to five due quotes, dealt
 * as identify-the-speaker rounds. Finishing reschedules each one up the ladder
 * or back to tomorrow; it never touches scenario stars or unlocks.
 */
export function ReviewSession() {
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [checked, setChecked] = useState(false);
  const [summary, setSummary] = useState<QuizSummary | null>(null);
  const recordedRef = useRef(false);

  useEffect(() => {
    const progress = loadProgress();
    if (!progress) {
      setChecked(true);
      return;
    }
    const dueIds = dueReviewQuoteIds(progress);
    const byId = new Map(allQuotes.map((quote) => [quote.id, quote]));
    const legacyMissed = progress.missedQuotes.filter((id) => byId.has(id) && !dueIds.includes(id));
    const orderedIds = [...dueIds, ...legacyMissed].slice(0, 5);
    const quotes = orderedIds
      .map((id) => byId.get(id))
      .filter((quote): quote is (typeof allQuotes)[number] => Boolean(quote));
    if (quotes.length === 0) {
      setChecked(true);
      return;
    }
    const scenario: ScenarioDef = {
      id: "review",
      campaignId: "review",
      title: "Your review shelf",
      subtitle: "",
      roster: Array.from(new Set(quotes.map((quote) => quote.attribution.personId))),
      quotePool: quotes.map((quote) => quote.id),
      kinds: ["identify-speaker"],
      distractorMode: "library",
      rounds: quotes.length,
      timePerRound: 20,
      hintTokens: 1,
      unlocks: [],
      collectibles: [],
      status: "implemented",
    };
    const rounds = buildRounds(scenario, quotes, people, fakeItems, dailyKey()).map((round) => {
      const person = people.find((entry) => entry.id === round.quoteId);
      return person?.articleSlug
        ? { ...round, readingHref: `/atlas/thinkers/${person.articleSlug}`, readingTitle: person.name }
        : round;
    });
    setPrepared({ scenario, rounds });
    setChecked(true);
  }, []);

  function persist(progress: ProgressRecord, result: QuizSummary) {
    if (recordedRef.current) return progress;
    recordedRef.current = true;
    const byId = new Map(result.rounds.map((round) => [round.roundId, round]));
    const outcomes: ReviewOutcome[] = [];
    for (const entry of result.results) {
      const round = byId.get(entry.roundId);
      if (round && (!round.kind || round.kind === "identify-speaker")) {
        outcomes.push({ quoteId: round.quoteId, correct: entry.correct, hintUsed: entry.hintUsed });
      }
    }
    return applyReviewOutcomes(progress, outcomes);
  }

  if (!checked) {
    return (
      <section className="card mx-auto max-w-3xl p-8 text-center" aria-live="polite">
        <p className="font-body text-faded">Checking your review shelf…</p>
      </section>
    );
  }

  if (summary && prepared) {
    const correct = summary.results.filter((result) => result.correct).length;
    return (
      <section className="card mx-auto max-w-3xl space-y-3 p-6 text-center" aria-label="Review result">
        <p className="eyebrow">Shelf updated</p>
        <p className="font-headline text-2xl">Review complete</p>
        <p className="font-body text-faded">
          {correct} of {summary.results.length} remembered. Missed and hinted lines come back
          tomorrow; clean answers move further out.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Link href="/" className="btn-primary">
            Back to your desk
          </Link>
          <Link href="/daily" className="btn-secondary px-5 py-2.5 text-xs">
            Today&apos;s challenge
          </Link>
        </div>
      </section>
    );
  }

  if (!prepared) {
    return (
      <section className="card mx-auto max-w-3xl space-y-3 p-8 text-center" aria-label="Nothing due">
        <p className="eyebrow">Nothing due</p>
        <h2 className="font-headline text-2xl">The shelf is clear — for now</h2>
        <p className="mx-auto max-w-xl font-body text-sm leading-relaxed text-faded">
          Quotes you miss (or only get with a hint) will appear here when they are due again.
          Play a scenario or today&apos;s challenge to stock the shelf.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Link href="/daily" className="btn-primary">
            Today&apos;s challenge
          </Link>
          <Link href="/campaign" className="btn-secondary">
            Browse scenarios
          </Link>
        </div>
      </section>
    );
  }

  return (
    <QuizRound
      scenario={prepared.scenario}
      rounds={prepared.rounds}
      onFinished={setSummary}
      timed
      persistSummary={persist}
    />
  );
}
