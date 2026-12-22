import { allQuotes } from "@/content/quotes";
import type { Quote } from "./types";

/** Accent- and punctuation-insensitive search normalisation shared by atlas and quotes. */
export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

/** True when every normalised query token appears in the haystack. */
export function matchesSearch(haystack: string, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  const hay = normalizeSearchText(haystack);
  return normalizedQuery.split(" ").every((token) => hay.includes(token));
}

export interface QuoteSearchHit {
  quote: Quote;
  score: number;
}

/**
 * Ranked quote search: phrase hits in the text beat attribution hits, which beat
 * alias hits; token-only matches rank below all phrase hits.
 */
export function searchQuotes(query: string, quotes: readonly Quote[] = allQuotes, limit = 12): QuoteSearchHit[] {
  const normalized = normalizeSearchText(query);
  if (!normalized) return [];
  const hits: QuoteSearchHit[] = [];
  for (const quote of quotes) {
    const text = normalizeSearchText(quote.text);
    const label = normalizeSearchText(quote.attribution.label);
    const aliases = quote.aliases.map(normalizeSearchText).join(" ");
    let score = 0;
    if (text.includes(normalized)) score += 3;
    if (label.includes(normalized) || aliases.includes(normalized)) score += 2;
    if (score === 0) {
      const haystack = `${text} ${label} ${aliases}`;
      if (!normalized.split(" ").every((token) => haystack.includes(token))) continue;
      score = 1;
    }
    hits.push({ quote, score });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}
