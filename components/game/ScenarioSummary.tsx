import Link from "next/link";
import type { ScenarioDef, ScenarioReward } from "@/lib/content/types";
import type { QuizSummary } from "@/lib/game/types";
import type { FinaleOutcome } from "@/lib/puzzles";
import { RewardCard } from "./RewardCard";

function finaleMessage(finale: FinaleOutcome | null): string | null {
  if (!finale) return null;
  if (finale.status === "skipped") return "Finale skipped. The reward card stays locked until you solve it.";
  return finale.perfect
    ? "Finale solved without a hint. Card and title added to your cabinet."
    : "Finale solved. Card and title added to your cabinet.";
}

/** ADR-0020: the post-quiz summary, with the optional finale result and reward. */
export function ScenarioSummary({
  scenario,
  quiz,
  finale,
  reward,
  onReplay,
}: {
  scenario: ScenarioDef;
  quiz: QuizSummary;
  finale: FinaleOutcome | null;
  reward?: ScenarioReward;
  onReplay: () => void;
}) {
  const { stars, score, bestStreak, results, rounds } = quiz;
  const message = finaleMessage(finale);

  return (
    <div className="mx-auto max-w-xl">
      <div className="card px-5 py-10 text-center sm:px-6">
        <p className="eyebrow">Library shelf restored</p>
        <p
          className="mt-4 font-headline text-5xl tracking-widest text-gold"
          aria-label={`${stars} of 3 stars`}
        >
          {"★".repeat(stars)}
          <span className="text-wood">{"★".repeat(3 - stars)}</span>
        </p>
        <p className="mt-5 font-body text-lg text-faded">
          {score} points · best streak {bestStreak}×
        </p>
        {stars >= 2 && scenario.unlocks.length > 0 && (
          <p className="mt-2 font-label text-xs text-gold">
            Unlocked: {scenario.unlocks.join(", ")}
          </p>
        )}
        {stars < 2 && (
          <p className="mt-2 font-label text-xs text-outline">
            Two stars unlock the deep notes for this scenario&apos;s thinkers.
          </p>
        )}
        {message && <p className="mt-2 font-label text-xs text-gold">{message}</p>}
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" onClick={onReplay} className="btn-primary">
            Replay
          </button>
          <Link href="/campaign" className="btn-secondary">
            Back to the Library
          </Link>
        </div>
      </div>

      {reward && (
        <div className="mt-4">
          <RewardCard
            reward={reward}
            earned={finale?.status === "solved"}
            lockedLabel={scenario.title}
          />
        </div>
      )}

      <section aria-labelledby="round-review" className="mt-4 card p-5">
        <h2 id="round-review" className="font-label text-[11px] uppercase tracking-wider text-gold">
          Round review
        </h2>
        <ul className="mt-3 space-y-2">
          {results.map((result) => {
            const reviewed = rounds.find((round) => round.roundId === result.roundId);
            const answer = reviewed?.options[reviewed.correctIndex];
            return (
              <li
                key={result.roundId}
                className="flex items-baseline justify-between gap-3 font-label text-xs"
              >
                <span className={result.correct ? "text-gold" : "text-rose"}>
                  <span aria-hidden="true">{result.correct ? "✓" : "✗"}</span>{" "}
                  {reviewed?.text ?? result.roundId}
                </span>
                <span className="shrink-0 text-right text-outline">{answer}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
