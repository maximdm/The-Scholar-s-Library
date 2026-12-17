import { scenarioRewards } from "@/content/rewards/scenarios";
import type { ScenarioReward } from "@/lib/content/types";

const byScenario = new Map<string, ScenarioReward>(
  scenarioRewards.map((reward) => [reward.scenarioId, reward]),
);

export function getScenarioReward(scenarioId: string): ScenarioReward | undefined {
  return byScenario.get(scenarioId);
}

export function allScenarioRewards(): ScenarioReward[] {
  return scenarioRewards;
}
