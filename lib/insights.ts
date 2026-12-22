import type { Quote, ScenarioDef } from "@/lib/content/types";

export interface FeedbackRow {
  scenario_id: string;
  quote_id?: string | null;
  verdict: string;
}

export interface FeedbackSummary {
  total: number;
  obscure: number;
  obscureRate: number;
  byScenario: Array<{ scenarioId: string; total: number; obscure: number; obscureRate: number }>;
  byQuote: Array<{ quoteId: string; scenarioId: string; total: number; obscure: number; obscureRate: number }>;
}

/** Aggregates round-fairness votes (ADR-0025) into per-scenario and per-quote rates. */
export function summarizeFeedback(rows: readonly FeedbackRow[]): FeedbackSummary {
  const byScenario = new Map<string, { total: number; obscure: number }>();
  const byQuote = new Map<string, { scenarioId: string; total: number; obscure: number }>();
  let obscure = 0;
  for (const row of rows) {
    const isObscure = row.verdict === "obscure";
    if (isObscure) obscure += 1;
    const scenario = byScenario.get(row.scenario_id) ?? { total: 0, obscure: 0 };
    scenario.total += 1;
    if (isObscure) scenario.obscure += 1;
    byScenario.set(row.scenario_id, scenario);
    if (row.quote_id) {
      const quote = byQuote.get(row.quote_id) ?? { scenarioId: row.scenario_id, total: 0, obscure: 0 };
      quote.total += 1;
      if (isObscure) quote.obscure += 1;
      byQuote.set(row.quote_id, quote);
    }
  }
  const rate = (part: number, whole: number) => (whole === 0 ? 0 : part / whole);
  return {
    total: rows.length,
    obscure,
    obscureRate: rate(obscure, rows.length),
    byScenario: [...byScenario.entries()]
      .map(([scenarioId, counts]) => ({ scenarioId, ...counts, obscureRate: rate(counts.obscure, counts.total) }))
      .sort((a, b) => b.obscureRate - a.obscureRate || b.total - a.total),
    byQuote: [...byQuote.entries()]
      .map(([quoteId, counts]) => ({ quoteId, ...counts, obscureRate: rate(counts.obscure, counts.total) }))
      .filter((entry) => entry.total >= 3)
      .sort((a, b) => b.obscureRate - a.obscureRate || b.total - a.total)
      .slice(0, 12),
  };
}

export interface ContentHealth {
  totalQuotes: number;
  missingTakeaways: number;
  byRights: Record<string, number>;
  byTransmission: Record<string, number>;
  oldestReviews: Array<{ kind: "quote" | "article"; id: string; label: string; reviewedAt: string }>;
  thinPools: Array<{ scenarioId: string; poolSize: number }>;
  scenariosWithoutSourceCheck: string[];
}

/** Content-operations view over the typed library: coverage, rights and review age. */
export function buildContentHealth(
  quotes: readonly Quote[],
  scenarios: readonly ScenarioDef[],
  articles: ReadonlyArray<{ slug: string; title: string; reviewedAt: string }>,
): ContentHealth {
  const byRights: Record<string, number> = {};
  const byTransmission: Record<string, number> = {};
  let missingTakeaways = 0;
  for (const quote of quotes) {
    byRights[quote.rightsStatus] = (byRights[quote.rightsStatus] ?? 0) + 1;
    const transmission = quote.transmission ?? "unclassified";
    byTransmission[transmission] = (byTransmission[transmission] ?? 0) + 1;
    if (!quote.takeaway) missingTakeaways += 1;
  }
  const oldestReviews = [
    ...quotes.map((quote) => ({
      kind: "quote" as const,
      id: quote.id,
      label: quote.text.length > 64 ? `${quote.text.slice(0, 64)}…` : quote.text,
      reviewedAt: quote.reviewedAt,
    })),
    ...articles.map((article) => ({
      kind: "article" as const,
      id: article.slug,
      label: article.title,
      reviewedAt: article.reviewedAt,
    })),
  ]
    .sort((a, b) => a.reviewedAt.localeCompare(b.reviewedAt))
    .slice(0, 12);

  return {
    totalQuotes: quotes.length,
    missingTakeaways,
    byRights,
    byTransmission,
    oldestReviews,
    thinPools: scenarios
      .map((scenario) => ({ scenarioId: scenario.id, poolSize: scenario.quotePool.length }))
      .filter((entry) => entry.poolSize < 12)
      .sort((a, b) => a.poolSize - b.poolSize),
    scenariosWithoutSourceCheck: scenarios
      .filter((scenario) => !scenario.kinds.includes("source-check"))
      .map((scenario) => scenario.id),
  };
}
