import { implementedScenarios } from "@/lib/campaign/registry";
import { fakeItems, quotesForScenario } from "@/content/quotes";
import { people } from "@/content/people";
import { buildRounds } from "@/lib/game/build-rounds";

/**
 * Missed-quote review queue (ADR-0016 data). Progress lives in localStorage, so the
 * server ships a serialisable lookup and the client resolves the player's own misses.
 */
export interface MissedQuoteEntry {
  quoteId: string;
  text: string;
  attribution: string;
  personId: string;
  scenarioId: string;
  scenarioTitle: string;
}

export interface MissedQuoteIndex {
  byQuoteId: Record<string, MissedQuoteEntry>;
  /** Older records stored round ids (`scenario-r3`); keep them resolvable. */
  byRoundId: Record<string, string>;
}

export function buildMissedQuoteIndex(): MissedQuoteIndex {
  const byQuoteId: Record<string, MissedQuoteEntry> = {};
  const byRoundId: Record<string, string> = {};

  for (const scenario of implementedScenarios) {
    const quotes = quotesForScenario(scenario.id);
    for (const quote of quotes) {
      byQuoteId[quote.id] ??= {
        quoteId: quote.id,
        text: quote.text,
        attribution: quote.attribution.label,
        personId: quote.attribution.personId,
        scenarioId: scenario.id,
        scenarioTitle: scenario.title,
      };
    }
    for (const round of buildRounds(scenario, quotes, people, fakeItems)) {
      byRoundId[round.roundId] ??= round.quoteId;
    }
  }

  return { byQuoteId, byRoundId };
}
