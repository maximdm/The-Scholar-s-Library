import Link from "next/link";
import {
  campaigns,
  getScenario,
  implementedScenarios,
  scenarios,
  scenariosForCampaign,
} from "@/lib/campaign/registry";
import { getPerson } from "@/content/people";
import { getWork } from "@/content/works";
import { allScenarioRewards } from "@/lib/rewards/registry";
import { ProgressSummary } from "@/components/campaign/ProgressSummary";
import { HowToPlayButton } from "@/components/game/HowToPlayButton";
import { RewardShelf } from "@/components/game/RewardShelf";
import { ScenarioStars } from "@/components/campaign/ScenarioStars";

function roleNames(ids: string[], limit: number): string[] {
  return ids
    .map((id) => getPerson(id)?.name ?? getWork(id)?.title)
    .filter((name): name is string => Boolean(name))
    .slice(0, limit);
}

export default async function CampaignHubPage({
  searchParams,
}: {
  searchParams: Promise<{ campaign?: string; filter?: string }>;
}) {
  const { campaign: campaignFilter, filter } = await searchParams;
  const playable = new Set(implementedScenarios.map((s) => s.id));
  const onlyPlayable = filter === "playable";

  const chips = [
    { label: "All", href: "/campaign", active: !campaignFilter && !onlyPlayable },
    { label: "Playable", href: "/campaign?filter=playable", active: onlyPlayable },
    ...campaigns.map((c) => ({
      label: c.title,
      href: `/campaign?campaign=${c.id}`,
      active: campaignFilter === c.id,
    })),
  ];

  const visibleCampaigns = campaigns
    .filter((c) => !campaignFilter || c.id === campaignFilter)
    .map((c) => ({
      campaign: c,
      list: scenariosForCampaign(c.id).filter((s) => !onlyPlayable || playable.has(s.id)),
    }))
    .filter((entry) => entry.list.length > 0);

  return (
    <div className="space-y-6">
      <header className="animate-fade-up space-y-1">
        <p className="eyebrow">The Library</p>
        <h1 className="font-headline text-3xl font-bold tracking-tight sm:text-4xl">Pick a scenario</h1>
        <p className="font-body text-sm text-faded">
          {implementedScenarios.length} playable now · {scenarios.length} registered across{" "}
          {campaigns.length} campaigns
        </p>
        <div className="pt-1">
          <HowToPlayButton className="btn-secondary px-4 py-2 text-xs" />
        </div>
      </header>

      <div className="animate-fade-up delay-1">
        <ProgressSummary implementedIds={implementedScenarios.map((s) => s.id)} />
      </div>

      <div className="animate-fade-up delay-2">
        <RewardShelf
          entries={allScenarioRewards().map((reward) => ({
            reward,
            scenarioTitle: getScenario(reward.scenarioId)?.title ?? reward.scenarioId,
          }))}
        />
      </div>

      <nav aria-label="Filter campaigns" className="-mx-4 animate-fade-up overflow-x-auto px-4 pb-1 delay-2 sm:mx-0 sm:flex-wrap sm:px-0">
        <ul className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
          {chips.map((chip) => (
            <li key={chip.href}>
              <Link
                href={chip.href}
                aria-current={chip.active ? "true" : undefined}
                className={`inline-block whitespace-nowrap rounded-full px-3 py-1.5 font-label text-xs transition-colors ${
                  chip.active ? "bg-gold-leaf text-ink-on-gold" : "bg-wood text-faded hover:text-gold"
                }`}
              >
                {chip.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-labelledby="all-campaigns" className="animate-fade-up space-y-3 delay-3">
        <h2 id="all-campaigns" className="font-headline text-2xl">
          {campaignFilter ? campaigns.find((c) => c.id === campaignFilter)?.title : "Campaigns"}
        </h2>
        <ul className="space-y-3">
          {visibleCampaigns.map(({ campaign, list }) => {
            const hasPlayable = list.some((s) => playable.has(s.id));
            return (
              <li key={campaign.id}>
                <details open={hasPlayable || Boolean(campaignFilter)} className="card overflow-hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 focus-visible:outline-2 focus-visible:outline-gold">
                    <span className="font-headline text-lg text-parchment">{campaign.title}</span>
                    <span className="shrink-0 font-label text-[11px] uppercase tracking-wider text-outline">
                      {campaign.periodLabel} · {list.length}
                    </span>
                  </summary>
                  <ul className="divide-y divide-outline-quiet/50 border-t border-outline-quiet/50">
                    {list.map((scenario) => {
                      const names = roleNames(scenario.roster, 4);
                      return (
                        <li
                          key={scenario.id}
                          className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="font-body text-parchment">{scenario.title}</p>
                            <p className="mt-0.5 truncate font-label text-[11px] text-outline">
                              {names.length > 0
                                ? `${names.join(" · ")}${scenario.roster.length > names.length ? "…" : ""}`
                                : `${scenario.roster.length} thinkers · ${scenario.rounds} rounds`}
                            </p>
                          </div>
                          {playable.has(scenario.id) ? (
                            <span className="flex shrink-0 items-center gap-2">
                              <ScenarioStars scenarioId={scenario.id} />
                              <Link
                                href={`/campaign/${scenario.id}`}
                                className="rounded-full bg-gold px-4 py-1.5 text-center font-label text-xs text-ink-on-gold hover:bg-gold-leaf"
                              >
                                Play
                              </Link>
                            </span>
                          ) : (
                            <span className="shrink-0 font-label text-[11px] uppercase tracking-wider text-outline">
                              Coming soon
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </details>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
