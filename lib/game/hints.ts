import type { DistractorMode, Person, Quote } from "@/lib/content/types";
import { eraLabel, regionLabel } from "@/lib/content/labels";

/**
 * A real hint is a true, non-identifying fact about the answer that the round
 * is not already showing. It never contains the answer's name.
 *
 * Priority: the fact the clue ladder is *not* revealing first, then era (only
 * when it is not already a free clue), region, and the initial as a last resort.
 */
export function hintFor(
  quote: Quote,
  person: Person | undefined,
  mode: DistractorMode,
  existingClues: readonly string[] = [],
): string | undefined {
  const facts: string[] = [];
  if (person?.lifespan) facts.push(`Lived: ${person.lifespan}`);
  if (person?.school) facts.push(`School: ${person.school}`);
  if (mode !== "shelf") facts.push(`Era: ${eraLabel(person?.era ?? quote.era)}`);
  if (person?.region) facts.push(`Region: ${regionLabel(person.region)}`);
  facts.push(`The name begins with “${quote.attribution.label[0]}”`);

  return facts.find((fact) => !existingClues.includes(fact));
}
