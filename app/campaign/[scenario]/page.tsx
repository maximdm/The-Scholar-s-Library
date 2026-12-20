import { notFound } from "next/navigation";
import { getScenario } from "@/lib/campaign/registry";
import { fakeItems, quotesForScenario } from "@/content/quotes";
import { people } from "@/content/people";
import { findArticleBySlug, sectionHref } from "@/lib/content/loader";
import { buildRounds } from "@/lib/game/build-rounds";
import { getScenarioReward } from "@/lib/rewards/registry";
import { ScenarioPlay } from "@/components/game/ScenarioPlay";

/** One generic page for all 38 scenarios (ADR-0010). */
export default async function ScenarioPage({ params }: { params: Promise<{ scenario: string }> }) {
  const { scenario: id } = await params;
  const scenario = getScenario(id);
  if (!scenario) notFound();

  if (scenario.status !== "implemented") {
    return (
      <div className="rounded-xl bg-desk p-8 outline outline-1 outline-outline-quiet">
        <p className="font-label text-xs uppercase tracking-wider text-gold">Registered</p>
        <h1 className="mt-2 font-headline text-3xl">{scenario.title}</h1>
        <p className="mt-3 font-body text-faded">
          This scenario is designed and registered, but its verified quote pool is not authored yet.
        </p>
      </div>
    );
  }

  const rounds = buildRounds(scenario, quotesForScenario(scenario.id), people, fakeItems);
  const nextArticle = scenario.unlocks
    .map((slug) => findArticleBySlug(slug))
    .find((article) => article !== null);
  const nextReading = nextArticle
    ? { title: nextArticle.frontmatter.title, href: sectionHref(nextArticle) }
    : undefined;
  return (
    <ScenarioPlay
      scenario={scenario}
      rounds={rounds}
      reward={getScenarioReward(scenario.id)}
      nextReading={nextReading}
    />
  );
}
