import type { DistractorMode, Person, Quote } from "@/lib/content/types";
import { createRng, hashSeed, shuffle } from "@/lib/prng";

/**
 * ADR-0019: wrong answer labels may come from the whole thinker pool, while the
 * correct answer stays the quote's attributed thinker.
 *
 * `shelf` keeps the old behaviour (authored distractors, same era).
 * `library` mixes a near-miss, an adjacent era and a wildcard.
 * `wild` draws uniformly from everyone.
 */
export type { DistractorMode };

/**
 * Rough shelf order used only for weighting. It is an editorial ordering, not a
 * historical claim (see the orientation-metadata rule in AGENTS.md).
 */
const ERA_ORDER = [
  "ancient-greece",
  "rome",
  "asian-thought",
  "long-bridge",
  "medieval",
  "early-modern",
  "enlightenment",
  "existentialist",
  "eastern",
  "modern",
] as const;

export function eraRank(era: string): number {
  const index = ERA_ORDER.indexOf(era as (typeof ERA_ORDER)[number]);
  return index === -1 ? ERA_ORDER.length : index;
}

/** Case-, accent- and punctuation-insensitive key for label comparisons. */
export function normalizeLabel(label: string): string {
  return label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Picks up to `count` unique wrong labels. The correct person is excluded by id,
 * name and alias so an alias can never create a duplicate option.
 */
export function pickDistractors(
  quote: Quote,
  people: readonly Person[],
  mode: DistractorMode,
  roundId: string,
  count = 3,
): string[] {
  const correctNorm = normalizeLabel(quote.attribution.label);
  const correct = people.find((person) => person.id === quote.attribution.personId);
  const reserved = new Set<string>([
    correctNorm,
    ...(correct ? [normalizeLabel(correct.name), ...correct.aliases.map(normalizeLabel)] : []),
  ]);

  const seen = new Set<string>(reserved);
  const candidates: Person[] = [];
  for (const person of people) {
    if (person.id === quote.attribution.personId) continue;
    const names = [person.name, ...person.aliases].map(normalizeLabel);
    if (names.some((name) => reserved.has(name))) continue;
    const key = normalizeLabel(person.name);
    if (seen.has(key)) continue;
    seen.add(key);
    candidates.push(person);
  }

  const rng = createRng(hashSeed(`${roundId}:${mode}`));
  const remaining = shuffle(candidates, rng);
  const picked: string[] = [];

  function take(predicate: (person: Person) => boolean): boolean {
    if (picked.length >= count) return false;
    const index = remaining.findIndex(predicate);
    if (index === -1) return false;
    const [person] = remaining.splice(index, 1);
    picked.push(person.name);
    return true;
  }

  function fill(predicate: (person: Person) => boolean): void {
    while (take(predicate)) {
      // keep taking while the bucket has members
    }
  }

  if (mode === "shelf") {
    // Authored lists first, canonicalised against the person records.
    for (const label of quote.distractors) {
      if (picked.length >= count) break;
      const norm = normalizeLabel(label);
      if (reserved.has(norm) || picked.some((name) => normalizeLabel(name) === norm)) continue;
      const index = remaining.findIndex((person) =>
        [person.name, ...person.aliases].some((name) => normalizeLabel(name) === norm),
      );
      if (index === -1) continue;
      const [person] = remaining.splice(index, 1);
      picked.push(person.name);
    }
    fill((person) => person.era === quote.era);
    fill(() => true);
    return picked;
  }

  if (mode === "library") {
    const base = eraRank(quote.era);
    if (correct?.school) take((person) => person.school === correct.school);
    take((person) => person.era === quote.era);
    if (correct?.region) take((person) => person.region === correct.region);
    take((person) => Math.abs(eraRank(person.era) - base) === 1);
    take((person) => Math.abs(eraRank(person.era) - base) === 2);
    take((person) => person.era !== quote.era);
    fill(() => true);
    return picked;
  }

  fill(() => true);
  return picked;
}

/**
 * Full option labels for a round: the seeded picks plus authored fallbacks, so
 * old content still yields four unique options when the person pool is small.
 */
export function buildDistractorLabels(
  quote: Quote,
  people: readonly Person[],
  mode: DistractorMode,
  roundId: string,
  count = 3,
): string[] {
  const labels = pickDistractors(quote, people, mode, roundId, count);
  const correct = people.find((person) => person.id === quote.attribution.personId);
  const reserved = new Set<string>([
    normalizeLabel(quote.attribution.label),
    ...(correct ? [normalizeLabel(correct.name), ...correct.aliases.map(normalizeLabel)] : []),
  ]);
  for (const fallback of quote.distractors) {
    if (labels.length >= count) break;
    const norm = normalizeLabel(fallback);
    if (reserved.has(norm)) continue;
    if (labels.some((label) => normalizeLabel(label) === norm)) continue;
    labels.push(fallback);
  }
  return labels;
}
