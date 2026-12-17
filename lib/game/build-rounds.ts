import type { DistractorMode, FakeItem, Person, Quote, ScenarioDef } from "@/lib/content/types";
import { eraLabel } from "@/lib/content/labels";
import { buildDistractorLabels } from "./distractors";
import { hintFor } from "./hints";
import type { RoundView } from "./types";

/** Every Nth round becomes a spot-the-fake when the scenario has fake items. */
export const FAKE_ROUND_EVERY = 4;

function cluesFor(quote: Quote, person: Person | undefined, mode: DistractorMode): string[] {
  const clues: string[] = [];
  if (person?.school) clues.push(`School: ${person.school}`);
  else if (person?.lifespan) clues.push(`Lived: ${person.lifespan}`);
  // ADR-0019: with cross-era options the era clue would give the answer away.
  if (mode === "shelf") clues.push(`Era: ${eraLabel(quote.era)}`);
  clues.push(`The name begins with “${quote.attribution.label[0]}”`);
  return clues;
}

/**
 * Builds a scenario's rounds. Deterministic option rotation keeps the correct
 * answer from always sitting in the same slot; clue ladders alternate with plain
 * rounds, and a spot-the-fake round replaces every fourth round when fake items
 * exist for the scenario.
 */
export function buildRounds(
  scenario: ScenarioDef,
  quotes: Quote[],
  people: Person[] = [],
  fakes: FakeItem[] = [],
): RoundView[] {
  const pool = scenario.quotePool
    .map((id) => quotes.find((q) => q.id === id))
    .filter((q): q is Quote => q !== undefined)
    .slice(0, scenario.rounds);

  const scenarioFakes = fakes.filter((f) => f.scenarioIds.includes(scenario.id));
  const mode = scenario.distractorMode;
  let fakeCursor = 0;

  return pool.map((quote, index) => {
    const roundId = `${scenario.id}-r${index + 1}`;
    if (index % FAKE_ROUND_EVERY === FAKE_ROUND_EVERY - 1 && fakeCursor < scenarioFakes.length) {
      const fake = scenarioFakes[fakeCursor++];
      const genuine = pool
        .filter((q) => q.id !== quote.id)
        .slice(0, 3)
        .map((q) => q.text);
      const base = [fake.text, ...genuine];
      const shift = index % base.length;
      const options = [...base.slice(shift), ...base.slice(0, shift)];
      return {
        roundId,
        index,
        total: pool.length,
        quoteId: fake.id,
        text: "Three of these lines are genuine. One is a forgery.",
        prompt: "Which line is the impostor?",
        kind: "spot-the-fake",
        options,
        correctIndex: options.indexOf(fake.text),
        caveat: fake.explanation,
        sourceRef: fake.sourceRef,
      };
    }

    const base = [
      quote.attribution.label,
      ...buildDistractorLabels(quote, people, mode, roundId),
    ];
    const shift = index % base.length;
    const options = [...base.slice(shift), ...base.slice(0, shift)];
    const person = people.find((p) => p.id === quote.attribution.personId);
    // Alternate a clue ladder so consecutive rounds stay varied.
    const clues = index % 2 === 1 ? cluesFor(quote, person, mode) : undefined;
    return {
      roundId,
      index,
      total: pool.length,
      quoteId: quote.id,
      text: quote.text,
      options,
      correctIndex: options.indexOf(quote.attribution.label),
      caveat: quote.caveat,
      sourceRef: quote.sourceRef,
      clues,
      // A true fact the player can buy with a hint token.
      hint: hintFor(quote, person, mode, clues ?? []),
    };
  });
}
