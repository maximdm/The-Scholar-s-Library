import type { CaveatFlag, EraId, RegionId } from "./types";

/** ADR-0012: the caveat flags are a skill the player can learn, not just metadata. */
export const CAVEAT_FLAG_LABELS: Record<CaveatFlag, string> = {
  translation: "Translation",
  paraphrase: "Paraphrase",
  pseudonymous: "Pseudonymous",
  "oral-canon": "Oral canon",
  reported: "Reported",
  "later-formula": "Later formula",
};

export const CAVEAT_FLAG_GLOSSARY: Record<CaveatFlag, string> = {
  translation: "The wording is a translator's English; the original survives in another language.",
  paraphrase: "The sense is the author's, but the exact words are someone else's summary.",
  pseudonymous: "The text travels under a name that is probably not its author's.",
  "oral-canon": "It was carried by memory and performance before anyone wrote it down.",
  reported: "The author did not write it down; a later source says they said it.",
  "later-formula": "A memorable summary coined after the thinker, not their surviving wording.",
};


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
