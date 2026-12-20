"use client";

import { useEffect, useState } from "react";
import type { ScenarioDef, ScenarioReward } from "@/lib/content/types";
import type { QuizSummary, RoundView } from "@/lib/game/types";
import type { FinaleOutcome } from "@/lib/puzzles";
import { hasSeenTutorial } from "@/lib/onboarding/storage";
import { getOrCreateProgress, saveProgress } from "@/lib/progress/storage";
import { grantScenarioRewards } from "@/lib/progress/types";
import { FinaleStep } from "./finale/FinaleStep";
import { QuizRound } from "./QuizRound";
import { ScenarioSummary } from "./ScenarioSummary";
import { TutorialDialog } from "./TutorialDialog";

type Step = "quiz" | "finale" | "summary";

/** ADR-0020: quiz → finale → summary, one step machine for every scenario. */
export function ScenarioPlay({
  scenario,
  rounds,
  reward,
  nextReading,
}: {
  scenario: ScenarioDef;
  rounds: RoundView[];
  reward?: ScenarioReward;
  nextReading?: { title: string; href: string };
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

  return (
    <>
      {step === "quiz" && (
        <QuizRound
          key={attempt}
          scenario={scenario}
          rounds={rounds}
          onFinished={handleQuizFinished}
          // While onboarding is open (or not yet determined) the round clock waits.
          paused={tutorialOpen !== false}
        />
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
          onReplay={replay}
        />
      )}
    </>
  );
}
