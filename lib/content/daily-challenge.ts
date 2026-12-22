import { allQuotes, fakeItems } from "@/content/quotes";
import { people } from "@/content/people";
import { CAVEAT_FLAG_GLOSSARY, CAVEAT_FLAG_LABELS, eraLabel, regionLabel } from "@/lib/content/labels";
import { buildDistractorLabels } from "@/lib/game/distractors";
import { createRng, hashSeed, shuffle } from "@/lib/prng";
import type { RoundView } from "@/lib/game/types";
import type { Quote, ScenarioDef } from "./types";

export interface DailyChallenge {
  /** UTC date key the challenge is seeded from (YYYY-MM-DD). */
  dateKey: string;
  seed: string;
  rounds: RoundView[];
  scenario: ScenarioDef;
  quote: Quote;
}

function utcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function factsFor(personId: string): string | undefined {
  const person = people.find((entry) => entry.id === personId);
  if (!person) return undefined;
  return [person.lifespan, person.school, eraLabel(person.era), person.region ? regionLabel(person.region) : undefined]
    .filter((part): part is string => Boolean(part))
    .join(" · ");
}

function sourceFlagFor(quote: Quote) {
  const flag = quote.attribution.caveatFlag;
  return flag ? { label: CAVEAT_FLAG_LABELS[flag], note: CAVEAT_FLAG_GLOSSARY[flag] } : undefined;
}

/**
 * The daily challenge: four identify-the-speaker rounds plus one spot-the-fake,
 * drawn deterministically from the visitor's UTC date so everyone receives the
 * same five questions and a shared link deals the same set all day.
 */
export function getDailyChallenge(date: Date = new Date()): DailyChallenge {
  const dateKey = utcDateKey(date);
  const seed = `daily:${dateKey}`;
  const rng = createRng(hashSeed(seed));
  const shuffled = shuffle(allQuotes, rng);

  const picked: Quote[] = [];
  const usedPeople = new Set<string>();
  for (const quote of shuffled) {
    if (picked.length >= 4) break;
    if (usedPeople.has(quote.attribution.personId)) continue;
    usedPeople.add(quote.attribution.personId);
    picked.push(quote);
  }

  const identifyRounds: RoundView[] = picked.map((quote, i) => {
    const roundId = `daily-r${i + 1}`;
    const options = [quote.attribution.label, ...buildDistractorLabels(quote, people, "library", roundId)];
    const shift = i % options.length;
    const rotated = [...options.slice(shift), ...options.slice(0, shift)];
    return {
      roundId,
      index: i,
      total: 5,
      quoteId: quote.id,
      text: quote.text,
      kind: "identify-speaker",
      options: rotated,
      correctIndex: rotated.indexOf(quote.attribution.label),
      caveat: quote.caveat,
      sourceFlag: sourceFlagFor(quote),
      takeaway: quote.takeaway,
      facts: factsFor(quote.attribution.personId),
      sourceRef: quote.sourceRef,
    };
  });

  const fake = shuffle(fakeItems, rng)[0];
  const genuine = shuffled.filter((quote) => quote.id !== picked[0]?.id).slice(0, 3).map((quote) => quote.text);
  const fakeOptions = [fake.text, ...genuine];
  const fakeShift = 2 % fakeOptions.length;
  const fakeRotated = [...fakeOptions.slice(fakeShift), ...fakeOptions.slice(0, fakeShift)];
  identifyRounds.push({
    roundId: `daily-r${identifyRounds.length + 1}`,
    index: identifyRounds.length,
    total: 5,
    quoteId: fake.id,
    text: "Three of these lines are genuine. One is a forgery.",
    prompt: "Which line is the impostor?",
    kind: "spot-the-fake",
    plain: true,
    options: fakeRotated,
    correctIndex: fakeRotated.indexOf(fake.text),
    caveat: fake.explanation,
    sourceRef: fake.sourceRef,
  });

  const rounds = shuffle(identifyRounds, rng).map((round, index) => ({
    ...round,
    roundId: `daily-r${index + 1}`,
    index,
    total: 5,
  }));

  const scenario: ScenarioDef = {
    id: "daily-challenge",
    campaignId: "daily-challenge",
    title: "Today's Challenge",
    subtitle: "",
    roster: Array.from(usedPeople),
    quotePool: picked.map((quote) => quote.id),
    kinds: ["identify-speaker", "spot-the-fake"],
    distractorMode: "library",
    rounds: 5,
    timePerRound: 20,
    hintTokens: 1,
    unlocks: [],
    collectibles: [],
    status: "implemented",
  };

  return { dateKey, seed, rounds, scenario, quote: picked[0] };
}

/** Accepts only a real YYYY-MM-DD calendar date, else falls back to `fallback`. */
export function parseDailyDateKey(raw: string | string[] | undefined, fallback: Date = new Date()): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    if (date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d) {
      return value;
    }
  }
  return utcDateKey(fallback);
}

export function dailyChallengePath(dateKey: string): string {
  return `/daily?date=${dateKey}`;
}
