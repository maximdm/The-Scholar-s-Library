import type { CollageCard } from "@/lib/content/types";

/** Deterministic PRNG (mulberry32) so a seed reproduces a deck order in tests (ADR-0014). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleCards(cards: CollageCard[], seed: number): CollageCard[] {
  const random = seededRandom(seed);
  const result = [...cards];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export interface CollageFilters {
  era?: string;
  school?: string;
  kind?: string;
  excludeEra?: string;
  excludeSchool?: string;
  excludeKind?: string;
}

/** A fresh seed for a new session or a new collage. */
export function freshSeed(): number {
  return Math.floor(Math.random() * 2 ** 31);
}

export function shuffleIds(ids: string[], seed: number): string[] {
  const random = seededRandom(seed);
  const result = [...ids];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function filterCards(cards: CollageCard[], filters: CollageFilters): CollageCard[] {
  return cards.filter(
    (card) =>
      (!filters.era || card.era === filters.era) &&
      (!filters.school || card.school === filters.school) &&
      (!filters.kind || card.kind === filters.kind) &&
      (!filters.excludeEra || card.era !== filters.excludeEra) &&
      (!filters.excludeSchool || card.school !== filters.excludeSchool) &&
      (!filters.excludeKind || card.kind !== filters.excludeKind),
  );
}

const KIND_ORDER: CollageCard["kind"][] = [
  "thinker", "school", "idea", "work", "word", "fragment", "connector",
];

export function filterOptions(cards: CollageCard[]) {
  const unique = (values: (string | undefined)[]) => Array.from(new Set(values.filter((v): v is string => Boolean(v)))).sort();
  return {
    eras: unique(cards.map((c) => c.era)),
    schools: unique(cards.map((c) => c.school)),
    kinds: KIND_ORDER.filter((kind) => cards.some((c) => c.kind === kind)),
  };
}

/** Follow the thread: the next card in the deck sharing the source card's era or school. */
export function findRelatedCard(
  order: string[],
  cardsById: Map<string, CollageCard>,
  card: CollageCard,
): string | undefined {
  return order.find((id) => {
    const candidate = cardsById.get(id);
    if (!candidate) return false;
    return (
      (card.era !== undefined && candidate.era === card.era) ||
      (card.school !== undefined && candidate.school === card.school)
    );
  });
}
