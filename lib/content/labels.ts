import type { EraId, RegionId } from "./types";

/** Display names for eras, shared by the atlas, articles and clue ladders. */
export const ERA_LABELS: Record<EraId, string> = {
  "ancient-greece": "Ancient Greece",
  rome: "Rome",
  "asian-thought": "Asian Thought",
  "long-bridge": "The Long Bridge",
  medieval: "Medieval",
  "early-modern": "Early Modern",
  enlightenment: "Enlightenment",
  existentialist: "Existentialist",
  eastern: "Eastern",
  modern: "Modern",
};

export function eraLabel(era: string): string {
  return ERA_LABELS[era as EraId] ?? era;
}

/** Orientation-only region names for hints (not historical claims). */
export const REGION_LABELS: Record<RegionId, string> = {
  mediterranean: "the Mediterranean",
  china: "China",
  india: "India",
  persia: "Persia",
  "central-asia": "Central Asia",
  "islamic-golden-age": "the Islamic world",
  europe: "Europe",
  global: "the wider world",
};

export function regionLabel(region: string): string {
  return REGION_LABELS[region as RegionId] ?? region;
}
