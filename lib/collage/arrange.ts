import type { CollageCard } from "@/lib/content/types";
import type { PlacedCard } from "./state";

/**
 * Orientation order for eras, not a historical claim: the Atlas caption already says that
 * geographic and period metadata is for orientation only.
 */
const ERA_RANK: Record<string, number> = {
  "ancient-greece": 0,
  rome: 1,
  "asian-thought": 2,
  "long-bridge": 3,
  medieval: 4,
  "early-modern": 5,
  enlightenment: 6,
  existentialist: 7,
  eastern: 8,
  modern: 9,
};

export function eraRank(era?: string): number {
  if (!era) return Number.MAX_SAFE_INTEGER;
  return ERA_RANK[era] ?? Number.MAX_SAFE_INTEGER - 1;
}

/** Lay placed cards out in a grid, earliest era first, so anachronisms become visible. */
export function tidyByEra(
  placed: PlacedCard[],
  cardsById: Map<string, CollageCard>,
  canvasWidth: number,
): PlacedCard[] {
  const columns = Math.max(1, Math.floor((canvasWidth - 20) / 190));
  const sorted = [...placed].sort((a, b) => {
    const byEra = eraRank(cardsById.get(a.cardId)?.era) - eraRank(cardsById.get(b.cardId)?.era);
    if (byEra !== 0) return byEra;
    return (cardsById.get(a.cardId)?.text ?? a.cardId).localeCompare(cardsById.get(b.cardId)?.text ?? b.cardId);
  });
  return sorted.map((card, index) => ({
    ...card,
    x: 20 + (index % columns) * 190,
    y: 20 + Math.floor(index / columns) * 84,
  }));
}

const STOPWORDS = new Set([
  "the", "and", "that", "this", "with", "from", "into", "your", "their", "there", "which",
  "what", "when", "where", "have", "has", "had", "are", "was", "were", "been", "being",
  "for", "not", "but", "you", "all", "any", "can", "may", "must", "shall", "will", "would",
  "could", "should", "than", "then", "them", "they", "its", "it's", "only", "also", "more",
  "most", "some", "such", "other", "upon", "about", "without", "within", "over", "under",
]);

/** A playful title from the significant words already in the line. */
export function suggestTitle(line: string[], cardsById: Map<string, CollageCard>): string {
  const words = line
    .flatMap((id) => (cardsById.get(id)?.text ?? id).split(/\s+/))
    .map((word) => word.replace(/[^\p{L}\p{N}'-]/gu, ""))
    .filter((word) => word.length > 3 && !STOPWORDS.has(word.toLowerCase()));
  const picked = Array.from(new Set(words)).slice(0, 3);
  if (picked.length === 0) return "Untitled thought";
  return picked.map((word) => word[0].toUpperCase() + word.slice(1)).join(" & ");
}
