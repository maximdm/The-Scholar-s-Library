import Link from "next/link";
import type { ScenarioDef, ScenarioReward } from "@/lib/content/types";
import type { QuizSummary } from "@/lib/game/types";
import type { FinaleOutcome } from "@/lib/puzzles";
import { RewardCard } from "./RewardCard";
import { ShareResultButton } from "./ShareResultButton";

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
  nextReading,
  unlockTitles,
  sharePath,
  onReplay,
}: {
  scenario: ScenarioDef;
  quiz: QuizSummary;
  finale: FinaleOutcome | null;
  reward?: ScenarioReward;
  nextReading?: { title: string; href: string };
  unlockTitles?: string[];
  sharePath?: string;
  onReplay: () => void;
}) {
  const { stars, score, bestStreak, results, rounds } = quiz;
  const message = finaleMessage(finale);
  const unlockNames =
    unlockTitles && unlockTitles.length === scenario.unlocks.length
      ? unlockTitles
      : scenario.unlocks;
  const unlockLine =
    scenario.unlocks.length === 0
      ? null
      : stars >= 2
        ? `Unlocked: ${unlockNames.join(", ")}`
        : "Two stars unlock the deep notes for this scenario's thinkers.";
  const shareText = `${scenario.title}: ${stars}/3 stars · ${score} pts · best streak ${bestStreak}× — The Scholar's Library`;
  const statusLines = [message, unlockLine].filter((line): line is string => Boolean(line));
  const [primaryStatus, ...moreStatus] = statusLines;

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
        {primaryStatus && <p className="mt-2 font-label text-xs text-gold">{primaryStatus}</p>}
        {moreStatus.length > 0 && (
          <details className="mt-3">
            <summary className="cursor-pointer font-label text-[11px] text-outline hover:text-gold">
              More about this scenario
            </summary>
            <div className="mt-2 space-y-1">
              {moreStatus.map((line) => (
                <p key={line} className="font-label text-[11px] leading-relaxed text-faded">
                  {line}
                </p>
              ))}
            </div>
          </details>
        )}
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" onClick={onReplay} className="btn-primary">
            Replay
          </button>
          <Link href="/campaign" className="btn-secondary">
            Back to the Library
          </Link>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <ShareResultButton text={shareText} path={sharePath} />
          {sharePath && (
            <Link href={sharePath} className="btn-ghost">
              Challenge a friend with this draw
            </Link>
          )}
        </div>
        {nextReading && (
          <p className="mt-5 font-label text-xs">
            <Link href={nextReading.href} className="text-gold hover:underline">
              Next from the Atlas: {nextReading.title} →
            </Link>
          </p>
        )}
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
