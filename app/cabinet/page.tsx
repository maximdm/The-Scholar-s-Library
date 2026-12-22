import { campaigns, implementedScenarios, scenariosForCampaign } from "@/lib/campaign/registry";
import { allScenarioRewards } from "@/lib/rewards/registry";
import { getScenario } from "@/lib/campaign/registry";
import { Cabinet } from "@/components/game/Cabinet";
import { AccountSync } from "@/components/account/AccountSync";

/** The player's cabinet: cards, titles, campaign progress and streak calendar. */
export default function CabinetPage() {
  const entries = allScenarioRewards().map((reward) => ({
    reward,
    scenarioTitle: getScenario(reward.scenarioId)?.title ?? reward.scenarioId,
  }));
  return (
    <div className="space-y-8">
      <header className="animate-fade-up">
        <p className="eyebrow">Your cabinet</p>
        <h1 className="mt-2 font-headline text-3xl font-bold tracking-tight sm:text-4xl">
          What the shelf remembers
        </h1>
        <p className="mt-2 max-w-2xl font-body text-faded">
          Picture cards and titles from finales, your campaign progress, and the days the daily
          challenge got finished.
        </p>
      </header>
      <Cabinet
        entries={entries}
        campaigns={campaigns.map((campaign) => ({
          id: campaign.id,
          title: campaign.title,
          scenarioIds: scenariosForCampaign(campaign.id).map((scenario) => scenario.id),
        }))}
        scenarioIds={implementedScenarios.map((scenario) => scenario.id)}
      />
      <AccountSync />
    </div>
  );
}
