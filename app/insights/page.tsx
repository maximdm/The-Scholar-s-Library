import Link from "next/link";
import { allQuotes } from "@/content/quotes";
import { implementedScenarios, getScenario } from "@/lib/campaign/registry";
import { loadAllArticles } from "@/lib/content/loader";
import { createServerSupabase } from "@/lib/supabase/server";
import { buildContentHealth, summarizeFeedback, type FeedbackRow } from "@/lib/insights";

export const metadata = { title: "Insights", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Content health always; fairness-vote analytics when Supabase is configured. */
export default async function InsightsPage() {
  const articles = loadAllArticles();
  const health = buildContentHealth(
    allQuotes,
    implementedScenarios,
    articles.map((article) => ({
      slug: article.slug,
      title: article.frontmatter.title,
      reviewedAt: article.frontmatter.reviewedAt,
    })),
  );

  let feedback: ReturnType<typeof summarizeFeedback> | null = null;
  let feedbackNote = "Supabase is not configured here, so no votes are stored in this deployment.";
  const client = createServerSupabase();
  if (client) {
    const { data, error } = await client
      .from("round_feedback")
      .select("scenario_id, quote_id, verdict")
      .order("created_at", { ascending: false })
      .limit(1000);
    if (error) {
      feedbackNote = "Feedback could not be loaded (has migration 0003 been applied?).";
    } else {
      feedback = summarizeFeedback((data ?? []) as FeedbackRow[]);
      feedbackNote = `${feedback.total} votes analysed.`;
    }
  }

  const quoteById = new Map(allQuotes.map((quote) => [quote.id, quote]));

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Insights</p>
        <h1 className="mt-2 font-headline text-3xl font-bold tracking-tight sm:text-4xl">What the shelf reports</h1>
        <p className="mt-2 max-w-2xl font-body text-faded">
          Content health from the typed library, and round-fairness votes from players. Nothing here
          is per-player: aggregates only.
        </p>
      </header>

      <section aria-labelledby="feedback-summary" className="card space-y-3 p-5">
        <h2 id="feedback-summary" className="font-headline text-xl">Round fairness</h2>
        <p className="font-body text-sm text-faded">{feedbackNote}</p>
        {feedback && feedback.total > 0 && (
          <>
            <p className="font-body text-sm text-parchment">
              {feedback.obscure} of {feedback.total} votes say &ldquo;too obscure&rdquo; (
              {Math.round(feedback.obscureRate * 100)}%).
            </p>
            <ul className="divide-y divide-outline-quiet/50">
              {feedback.byScenario.slice(0, 8).map((row) => (
                <li key={row.scenarioId} className="flex items-baseline justify-between gap-3 py-2 font-label text-xs">
                  <span className="text-parchment">{getScenario(row.scenarioId)?.title ?? row.scenarioId}</span>
                  <span className="text-outline">
                    {row.obscure}/{row.total} obscure · {Math.round(row.obscureRate * 100)}%
                  </span>
                </li>
              ))}
            </ul>
            {feedback.byQuote.length > 0 && (
              <>
                <h3 className="pt-2 font-label text-[11px] uppercase tracking-wider text-gold">Most-flagged quotes</h3>
                <ul className="space-y-2">
                  {feedback.byQuote.map((row) => {
                    const quote = quoteById.get(row.quoteId);
                    return (
                      <li key={row.quoteId} className="font-body text-sm text-faded">
                        <Link href={`/quotes/${row.quoteId}`} className="text-gold hover:underline">
                          &ldquo;{quote?.text ?? row.quoteId}&rdquo;
                        </Link>{" "}
                        <span className="font-label text-[11px] text-outline">
                          {row.obscure}/{row.total} obscure
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </>
        )}
      </section>

      <section aria-labelledby="content-health" className="card space-y-3 p-5">
        <h2 id="content-health" className="font-headline text-xl">Content health</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <p className="font-label text-[11px] uppercase tracking-wider text-outline">Verified quotes</p>
            <p className="mt-1 font-headline text-2xl">{health.totalQuotes}</p>
            <p className="font-body text-sm text-faded">{health.missingTakeaways} without a takeaway</p>
          </div>
          <div>
            <p className="font-label text-[11px] uppercase tracking-wider text-outline">Rights</p>
            <ul className="mt-1 font-body text-sm text-faded">
              {Object.entries(health.byRights).map(([status, count]) => (
                <li key={status}>{status}: {count}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-label text-[11px] uppercase tracking-wider text-outline">Transmission</p>
            <ul className="mt-1 font-body text-sm text-faded">
              {Object.entries(health.byTransmission).map(([kind, count]) => (
                <li key={kind}>{kind}: {count}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="font-label text-[11px] uppercase tracking-wider text-gold">Thinnest pools</h3>
            <ul className="mt-2 space-y-1 font-body text-sm text-faded">
              {health.thinPools.length === 0 && <li>Every implemented pool holds at least 12 lines.</li>}
              {health.thinPools.map((pool) => (
                <li key={pool.scenarioId}>
                  <Link href={`/campaign/${pool.scenarioId}`} className="text-gold hover:underline">
                    {getScenario(pool.scenarioId)?.title ?? pool.scenarioId}
                  </Link>{" "}
                  · {pool.poolSize} lines
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-label text-[11px] uppercase tracking-wider text-gold">No source-check round</h3>
            <ul className="mt-2 space-y-1 font-body text-sm text-faded">
              {health.scenariosWithoutSourceCheck.length === 0 && <li>Every scenario teaches transmission.</li>}
              {health.scenariosWithoutSourceCheck.map((id) => (
                <li key={id}>
                  <Link href={`/campaign/${id}`} className="text-gold hover:underline">
                    {getScenario(id)?.title ?? id}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div>
          <h3 className="font-label text-[11px] uppercase tracking-wider text-gold">Oldest reviews — schedule a re-check</h3>
          <ul className="mt-2 space-y-1 font-body text-sm text-faded">
            {health.oldestReviews.map((entry) => (
              <li key={`${entry.kind}-${entry.id}`} className="flex flex-wrap gap-x-2">
                <span className="font-label text-[11px] uppercase tracking-wider text-outline">{entry.kind}</span>
                <span>{entry.label}</span>
                <span className="font-label text-[11px] text-outline">{entry.reviewedAt}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
