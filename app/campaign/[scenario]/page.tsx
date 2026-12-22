import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getScenario } from "@/lib/campaign/registry";
import { fakeItems, quotesForScenario } from "@/content/quotes";
import { people } from "@/content/people";
import { findArticleBySlug, sectionHref } from "@/lib/content/loader";
import { buildRounds } from "@/lib/game/build-rounds";
import { getScenarioReward } from "@/lib/rewards/registry";
import { ScenarioPlay } from "@/components/game/ScenarioPlay";
import { sanitizeSeed } from "@/lib/game/share-link";
import type { DistractorMode } from "@/lib/content/types";

const MODES: DistractorMode[] = ["shelf", "library", "wild"];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ scenario: string }>;
}): Promise<Metadata> {
  const { scenario: id } = await params;
  const scenario = getScenario(id);
  if (!scenario) return {};
  const path = `/campaign/${scenario.id}`;
  const description = `Play ${scenario.title}: ${scenario.rounds} verified rounds with sources, caveats and a finale puzzle in The Scholar's Library.`;
  return {
    title: scenario.title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      title: scenario.title,
      description,
      url: path,
      images: [{ url: "/images/hero-library.jpg", alt: "A candlelit scholar's library" }],
    },
    twitter: { card: "summary_large_image", title: scenario.title, description, images: ["/images/hero-library.jpg"] },
  };
}

/** One generic page for all 40 scenarios (ADR-0010). */
export default async function ScenarioPage({
  params,
  searchParams,
}: {
  params: Promise<{ scenario: string }>;
  searchParams: Promise<{ mode?: string; timed?: string; seed?: string }>;
}) {
  const { scenario: id } = await params;
  const { mode: modeParam, timed: timedParam, seed: seedParam } = await searchParams;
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

  const mode: DistractorMode = MODES.includes(modeParam as DistractorMode)
    ? (modeParam as DistractorMode)
    : scenario.distractorMode;
  const timed = timedParam !== "0";
  const effectiveScenario = { ...scenario, distractorMode: mode };
  const scenarioQuotes = quotesForScenario(scenario.id);
  // A seed in the URL deals the same draw to everyone who opens the link
  // (friend challenge); otherwise every visit deals a fresh subset.
  const drawSeed =
    sanitizeSeed(seedParam) ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const quotePersonId = new Map(scenarioQuotes.map((quote) => [quote.id, quote.attribution.personId]));
  const rounds = buildRounds(effectiveScenario, scenarioQuotes, people, fakeItems, drawSeed).map((round) => {
    const personId = quotePersonId.get(round.quoteId) ?? round.quoteId;
    const person = people.find((entry) => entry.id === personId);
    const article =
      findArticleBySlug(person?.articleSlug ?? personId) ?? findArticleBySlug(personId);
    return article
      ? { ...round, readingHref: sectionHref(article), readingTitle: article.frontmatter.title }
      : round;
  });
  const nextArticle = scenario.unlocks
    .map((slug) => findArticleBySlug(slug))
    .find((article) => article !== null);
  const nextReading = nextArticle
    ? { title: nextArticle.frontmatter.title, href: sectionHref(nextArticle) }
    : undefined;
  const unlockTitles = scenario.unlocks.map(
    (slug) => findArticleBySlug(slug)?.frontmatter.title ?? slug,
  );
  return (
    <ScenarioPlay
      scenario={scenario}
      rounds={rounds}
      reward={getScenarioReward(scenario.id)}
      nextReading={nextReading}
      mode={mode}
      timed={timed}
      seed={drawSeed}
      unlockTitles={unlockTitles}
    />
  );
}
