import Link from "next/link";
import { scenarios } from "@/lib/campaign/registry";
import { getDailyQuote } from "@/lib/content/daily-quote";
import { getDailyChallenge, parseDailyDateKey } from "@/lib/content/daily-challenge";
import { findArticleBySlug, sectionHref } from "@/lib/content/loader";
import { people } from "@/content/people";
import { DailyStreak } from "@/components/game/DailyStreak";
import { DailyChallenge } from "@/components/game/DailyChallenge";

/** Refresh hourly so the quote rolls over at midnight without a rebuild. */
export const revalidate = 3600;

/** One verified quote per day, plus the playable daily challenge sharing its date. */
export default async function DailyPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date: dateParam } = await searchParams;
  const dateKey = parseDailyDateKey(dateParam);
  const date = new Date(`${dateKey}T12:00:00Z`);
  const quote = getDailyQuote(date);
  const challenge = getDailyChallenge(date);
  const person = people.find((entry) => entry.id === quote.attribution.personId);
  const article =
    findArticleBySlug(person?.articleSlug ?? quote.attribution.personId) ??
    findArticleBySlug(quote.attribution.personId);
  const scenario = scenarios.find((entry) => entry.quotePool.includes(quote.id));

  const rounds = challenge.rounds.map((round) => {
    const roundPerson = people.find((entry) => entry.id === round.quoteId);
    const roundArticle =
      findArticleBySlug(roundPerson?.articleSlug ?? round.quoteId) ?? findArticleBySlug(round.quoteId);
    return roundArticle
      ? { ...round, readingHref: sectionHref(roundArticle), readingTitle: roundArticle.frontmatter.title }
      : round;
  });

  return (
    <div className="space-y-6">
      <header className="animate-fade-up">
        <p className="eyebrow">Today&apos;s quote · {dateKey}</p>
        <h1 className="mt-2 font-headline text-3xl font-bold tracking-tight sm:text-4xl">
          One line a day
        </h1>
        <p className="mt-2 max-w-2xl font-body text-faded">
          A single verified line from the library. Guess first, then check the source.
        </p>
        <div className="mt-3">
          <DailyStreak dateKey={dateKey} />
        </div>
      </header>

      <section
        id="daily-quote"
        className="card relative mx-auto max-w-3xl animate-fade-up overflow-hidden px-5 py-10 text-center delay-1 sm:px-10"
      >
        <div aria-hidden="true" className="hero-glow pointer-events-none absolute inset-0" />
        <blockquote className="relative font-body text-2xl italic leading-relaxed text-parchment sm:text-3xl">
          &ldquo;{quote.text}&rdquo;
        </blockquote>
        <details className="relative mt-6">
          <summary className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-wood px-3 py-1.5 font-label text-xs text-gold hover:text-gold-leaf">
            Who said it?
          </summary>
          <p className="mt-4 font-label text-sm text-parchment">{quote.attribution.label}</p>
          {quote.caveat && (
            <p className="mx-auto mt-2 max-w-xl font-body text-sm leading-relaxed text-faded">
              {quote.caveat}
            </p>
          )}
          <p className="mt-2 font-label text-[11px] text-outline">Source: {quote.sourceRef}</p>
        </details>
        <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3">
          {article && (
            <Link href={sectionHref(article)} className="btn-secondary px-5 py-2.5 text-xs">
              Read about {article.frontmatter.title}
            </Link>
          )}
          {scenario && (
            <Link href={`/campaign/${scenario.id}`} className="btn-primary px-5 py-2.5 text-xs">
              Play {scenario.title}
            </Link>
          )}
        </div>
      </section>

      <DailyChallenge scenario={challenge.scenario} rounds={rounds} dateKey={dateKey} />
    </div>
  );
}
