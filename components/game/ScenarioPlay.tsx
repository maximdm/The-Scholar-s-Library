"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { DistractorMode, ScenarioDef, ScenarioReward } from "@/lib/content/types";
import type { QuizSummary, RoundView } from "@/lib/game/types";
import type { FinaleOutcome } from "@/lib/puzzles";
import { hasSeenTutorial } from "@/lib/onboarding/storage";
import { getOrCreateProgress, saveProgress } from "@/lib/progress/storage";
import { grantScenarioRewards } from "@/lib/progress/types";
import { buildScenarioPath } from "@/lib/game/share-link";
import { FinaleStep } from "./finale/FinaleStep";
import { QuizRound } from "./QuizRound";
import { ScenarioSummary } from "./ScenarioSummary";
import { TutorialDialog } from "./TutorialDialog";

type Step = "quiz" | "finale" | "summary";

/** ADR-0020: quiz → finale → summary, one step machine for every scenario. */
const MODE_LABELS: Array<{ mode: DistractorMode; label: string; hint: string }> = [
  { mode: "shelf", label: "Shelf", hint: "Same-era names" },
  { mode: "library", label: "Library", hint: "Mixed eras" },
  { mode: "wild", label: "Wild", hint: "Anyone in the library" },
];

export function ScenarioPlay({
  scenario,
  rounds,
  reward,
  nextReading,
  mode = "library",
  timed = true,
  seed,
  unlockTitles,
}: {
  scenario: ScenarioDef;
  rounds: RoundView[];
  reward?: ScenarioReward;
  nextReading?: { title: string; href: string };
  mode?: DistractorMode;
  timed?: boolean;
  seed?: string;
  unlockTitles?: string[];
}) {
  const [attempt, setAttempt] = useState(0);
  const [step, setStep] = useState<Step>("quiz");
  const [quiz, setQuiz] = useState<QuizSummary | null>(null);
  const [finale, setFinale] = useState<FinaleOutcome | null>(null);
  // null until mounted: storage is only readable in the browser.
  const [tutorialOpen, setTutorialOpen] = useState<boolean | null>(null);

  useEffect(() => {
    setTutorialOpen(!hasSeenTutorial());
  }, []);

  function handleQuizFinished(summary: QuizSummary) {
    setQuiz(summary);
    setStep(scenario.finale ? "finale" : "summary");
  }

  function handleFinale(outcome: FinaleOutcome) {
    if (outcome.status === "solved" && reward) {
      const progress = grantScenarioRewards(getOrCreateProgress(), {
        cards: [reward.scenarioId],
        titles: [reward.title],
      });
      saveProgress(progress);
    }
    setFinale(outcome);
    setStep("summary");
  }

  function replay() {
    setAttempt((value) => value + 1);
    setQuiz(null);
    setFinale(null);
    setStep("quiz");
  }

  // One factory, rendered twice: inline on desktop, inside a popover on mobile.
  function settingsLinks() {
    return (
      <>
        <span className="hidden text-outline md:inline">Wrong answers from:</span>
        {MODE_LABELS.map(({ mode: optionMode, label, hint }) => (
          <Link
            key={optionMode}
            href={buildScenarioPath(scenario.id, { mode: optionMode, timed, seed })}
            title={hint}
            aria-current={optionMode === mode ? "true" : undefined}
            className={`rounded-full px-3 py-1.5 transition-colors ${
              optionMode === mode ? "bg-gold-leaf text-ink-on-gold" : "bg-wood hover:text-gold"
            }`}
          >
            {label}
          </Link>
        ))}
        <Link
          href={buildScenarioPath(scenario.id, { mode, timed: true, seed })}
          aria-current={timed ? "true" : undefined}
          className={`rounded-full px-3 py-1.5 transition-colors ${
            timed ? "bg-gold-leaf text-ink-on-gold" : "bg-wood hover:text-gold"
          }`}
        >
          Timed
        </Link>
        <Link
          href={buildScenarioPath(scenario.id, { mode, timed: false, seed })}
          aria-current={!timed ? "true" : undefined}
          className={`rounded-full px-3 py-1.5 transition-colors ${
            !timed ? "bg-gold-leaf text-ink-on-gold" : "bg-wood hover:text-gold"
          }`}
        >
          Study (untimed)
        </Link>
      </>
    );
  }

  return (
    <>
      {step === "quiz" && (
        <>
          <div className="mx-auto mb-4 hidden max-w-3xl flex-wrap items-center gap-2 font-label text-xs text-faded md:flex">
            {settingsLinks()}
          </div>
          <details className="mx-auto mb-4 max-w-3xl font-label text-xs text-faded md:hidden">
            <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-full bg-wood px-3 py-1.5 text-faded hover:text-gold">
              Round settings
              <span aria-hidden="true" className="text-outline">▾</span>
            </summary>
            <div className="mt-2 flex flex-wrap items-center gap-2">{settingsLinks()}</div>
          </details>
          <QuizRound
            key={attempt}
            scenario={scenario}
            rounds={rounds}
            onFinished={handleQuizFinished}
            // While onboarding is open (or not yet determined) the round clock waits.
            paused={tutorialOpen !== false}
            timed={timed}
          />
        </>
      )}
      {tutorialOpen && <TutorialDialog onClose={() => setTutorialOpen(false)} />}
      {step === "finale" && (
        <FinaleStep key={`finale-${attempt}`} scenario={scenario} onComplete={handleFinale} />
      )}
      {step === "summary" && quiz && (
        <ScenarioSummary
          scenario={scenario}
          quiz={quiz}
          finale={finale}
          reward={reward}
          nextReading={nextReading}
          unlockTitles={unlockTitles}
          sharePath={buildScenarioPath(scenario.id, { mode, timed, seed })}
          onReplay={replay}
        />
      )}
    </>
  );
}
