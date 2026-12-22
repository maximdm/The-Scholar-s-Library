import type { DistractorMode, FakeItem, Person, Quote, ScenarioDef } from "@/lib/content/types";
import { CAVEAT_FLAG_GLOSSARY, CAVEAT_FLAG_LABELS, ERA_LABELS, eraLabel, regionLabel } from "@/lib/content/labels";
import { createRng, hashSeed, shuffle } from "@/lib/prng";
import { buildDistractorLabels, eraRank } from "./distractors";
import { hintFor } from "./hints";
import type { RoundView } from "./types";

/** Every Nth round becomes a spot-the-fake when the scenario has fake items. */
export const FAKE_ROUND_EVERY = 4;
/** Every Nth round becomes a scenario-relevant trivia round when data allows. */
export const TRIVIA_ROUND_EVERY = 3;

const TRIVIA_CYCLE = ["which-school", "which-era", "who-belongs", "chronology"] as const;
type TriviaKind = (typeof TRIVIA_CYCLE)[number];

/** Compact facts for the reveal: what the library knows about a thinker. */
function factsFor(person: Person | undefined): string | undefined {
  if (!person) return undefined;
  const parts = [
    person.lifespan,
    person.school,
    eraLabel(person.era),
    person.region ? regionLabel(person.region) : undefined,
  ].filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(" · ") : undefined;
}

function cluesFor(quote: Quote, person: Person | undefined, mode: DistractorMode): string[] {
  const clues: string[] = [];
  if (person?.school) clues.push(`School: ${person.school}`);
  else if (person?.lifespan) clues.push(`Lived: ${person.lifespan}`);
  // ADR-0019: with cross-era options the era clue would give the answer away.
  if (mode === "shelf") clues.push(`Era: ${eraLabel(quote.era)}`);
  clues.push(`The name begins with “${quote.attribution.label[0]}”`);
  return clues;
}

/** For a tempting wrong name, the line the library actually files under them. */
function contrastsFor(
  quote: Quote,
  options: string[],
  pool: Quote[],
): { label: string; note: string }[] {
  return options
    .filter((label) => label !== quote.attribution.label)
    .flatMap((label) => {
      const other = pool.find(
        (entry) => entry.id !== quote.id && entry.attribution.label === label,
      );
      return other
        ? [{ label, note: `${label} is on record for “${other.text}”` }]
        : [];
    });
}

/** Correct answer plus rotated unique alternatives, then rotated into a slot. */
function pickOptions(correct: string, pool: string[], shift: number, count = 5): string[] {
  const others = Array.from(new Set(pool.filter((entry) => entry && entry !== correct)));
  const base = [correct, ...others.slice(0, Math.max(0, count - 1))];
  const position = base.length === 0 ? 0 : shift % base.length;
  return [...base.slice(position), ...base.slice(0, position)];
}

/** ADR-0025: fixed labels for a source-check round. */
const SOURCE_CHECK_OPTIONS = [
  "From the author's surviving work",
  "Through a later author's report",
  "It was invented for this game",
] as const;

type SourceCheckSubject = {
  quoteId: string;
  text: string;
  plain?: boolean;
  transmission: "direct" | "reported" | "fake";
  caveat?: string;
  sourceRef: string;
  facts?: string;
  takeaway?: string;
  sourceFlag?: { label: string; note: string };
};

function sourceFlagFor(quote: Quote): { label: string; note: string } | undefined {
  const flag = quote.attribution.caveatFlag;
  return flag ? { label: CAVEAT_FLAG_LABELS[flag], note: CAVEAT_FLAG_GLOSSARY[flag] } : undefined;
}

function buildSourceCheckRound(input: {
  roundId: string;
  index: number;
  total: number;
  subject: SourceCheckSubject;
}): RoundView {
  const { roundId, index, total, subject } = input;
  return {
    roundId,
    index,
    total,
    quoteId: subject.quoteId,
    text: subject.text,
    prompt: "How did this line reach us?",
    kind: "source-check",
    plain: subject.plain,
    options: [...SOURCE_CHECK_OPTIONS],
    correctIndex:
      subject.transmission === "direct" ? 0 : subject.transmission === "reported" ? 1 : 2,
    caveat: subject.caveat,
    sourceFlag: subject.sourceFlag,
    facts: subject.facts,
    takeaway: subject.takeaway,
    sourceRef: subject.sourceRef,
  };
}

function buildTriviaRound(input: {
  kind: TriviaKind;
  roundId: string;
  index: number;
  total: number;
  quote: Quote;
  scenario: ScenarioDef;
  people: Person[];
}): RoundView | null {
  const { kind, quote, scenario, people, roundId, index, total } = input;
  const person = people.find((entry) => entry.id === quote.attribution.personId);
  const common = { roundId, index, total, plain: true, kind };

  if (kind === "which-school") {
    const subject =
      person?.school !== undefined
        ? person
        : people.find((entry) => scenario.roster.includes(entry.id) && entry.school);
    if (!subject?.school) return null;
    const schools = people.map((entry) => entry.school).filter((entry): entry is string => Boolean(entry));
    if (new Set(schools).size < 4) return null;
    const options = pickOptions(subject.school, schools, index);
    return {
      ...common,
      quoteId: quote.id,
      text: subject.lifespan ? `${subject.name} · ${subject.lifespan}` : subject.name,
      prompt: "Which school is associated with this thinker?",
      options,
      correctIndex: options.indexOf(subject.school),
      caveat: `${subject.name} is associated with ${subject.school}.`,
      facts: factsFor(subject),
      sourceRef: subject.sourceRef,
      hint: `The school begins with “${subject.school[0]}”.`,
    };
  }

  if (kind === "which-era") {
    if (!person) return null;
    const correct = eraLabel(person.era);
    const options = pickOptions(correct, Object.values(ERA_LABELS), index);
    return {
      ...common,
      quoteId: quote.id,
      // No lifespan here: it would give the era away.
      text: person.school ? `${person.name} · ${person.school}` : person.name,
      prompt: "Which era fits this thinker?",
      options,
      correctIndex: options.indexOf(correct),
      caveat: `${person.name} is placed in the ${correct} era. Era labels are orientation only.`,
      facts: factsFor(person),
      sourceRef: person.sourceRef,
      hint: `The era begins with “${correct[0]}”.`,
    };
  }

  if (kind === "chronology") {
    if (!person) return null;
    const subjectRank = eraRank(person.era);
    const later = people.filter((candidate) => eraRank(candidate.era) > subjectRank);
    if (later.length < 4) return null;
    const start = index % later.length;
    const others = Array.from({ length: 4 }, (_, offset) => later[(start + offset) % later.length]);
    const base = [person.name, ...others.map((candidate) => candidate.name)];
    if (new Set(base).size !== base.length) return null;
    const position = index % base.length;
    const options = [...base.slice(position), ...base.slice(0, position)];
    return {
      ...common,
      quoteId: person.id,
      text: "Which of these thinkers comes from the earliest era?",
      prompt: "Earliest era first.",
      options,
      correctIndex: options.indexOf(person.name),
      caveat: `${person.name} is placed in ${eraLabel(person.era)}; the others are placed in later eras. Era labels are orientation only.`,
      facts: factsFor(person),
      sourceRef: person.sourceRef,
      hint: `The earliest thinker here belongs to the ${eraLabel(person.era)} era.`,
    };
  }

  // who-belongs
  const roster = scenario.roster
    .map((id) => people.find((entry) => entry.id === id))
    .filter((entry): entry is Person => Boolean(entry));
  if (roster.length < 4) return null;
  const outsiders = people.filter((entry) => !scenario.roster.includes(entry.id));
  if (outsiders.length === 0) return null;
  const outsider = outsiders[index % outsiders.length];
  const insiders = Array.from({ length: 4 }, (_, offset) => roster[(index + offset) % roster.length]);
  const base = [outsider.name, ...insiders.map((entry) => entry.name)];
  const position = index % base.length;
  const options = [...base.slice(position), ...base.slice(0, position)];
  return {
    ...common,
    quoteId: outsider.id,
    text: "Which of these is not on this scenario's roster?",
    prompt: "One name does not belong.",
    options,
    correctIndex: options.indexOf(outsider.name),
    caveat: `${outsider.name} is not part of ${scenario.title}.`,
    facts: factsFor(outsider),
    sourceRef: "campaign-registry",
    hint: `The answer is not in ${scenario.title}.`,
  };
}

/**
 * Builds a scenario's rounds. Quote rounds stay the backbone, with a fake round
 * every fourth and a scenario-relevant trivia round every third when the
 * scenario declares the kind and the content supports it.
 */
export function buildRounds(
  scenario: ScenarioDef,
  quotes: Quote[],
  people: Person[] = [],
  fakes: FakeItem[] = [],
  /** Optional draw seed: shuffles the pool before slicing, so a bigger pool yields different playthroughs. */
  seed?: string,
): RoundView[] {
  let ordered = scenario.quotePool
    .map((id) => quotes.find((q) => q.id === id))
    .filter((q): q is Quote => q !== undefined);
  if (seed && ordered.length > scenario.rounds) {
    ordered = shuffle(ordered, createRng(hashSeed(`${scenario.id}:${seed}`)));
  }
  const pool = ordered.slice(0, scenario.rounds);

  const scenarioFakes = fakes.filter((f) => f.scenarioIds.includes(scenario.id));
  const allowedKinds = new Set(scenario.kinds);
  const mode = scenario.distractorMode;
  const triviaOffset = scenario.id.length % TRIVIA_CYCLE.length;
  const sourceCheckSubjects: SourceCheckSubject[] = [
    ...pool
      .filter((quote) => quote.transmission === "direct" || quote.transmission === "reported")
      .map((quote) => {
        const person = people.find((p) => p.id === quote.attribution.personId);
        return {
          quoteId: quote.id,
          text: quote.text,
          transmission: quote.transmission as "direct" | "reported",
          caveat: quote.caveat,
          sourceRef: quote.sourceRef,
          facts: factsFor(person),
          takeaway: quote.takeaway,
          sourceFlag: sourceFlagFor(quote),
        };
      }),
    ...scenarioFakes.map((fake) => ({
      quoteId: fake.id,
      text: fake.text,
      plain: true,
      transmission: "fake" as const,
      caveat: fake.explanation,
      sourceRef: fake.sourceRef,
    })),
  ];
  let fakeCursor = 0;
  let triviaCount = 0;
  let sourceCheckUsed = false;
  let sourceCheckSubjectId: string | undefined;

  const rounds: RoundView[] = pool.map((quote, index) => {
    const roundId = `${scenario.id}-r${index + 1}`;

    if (index % FAKE_ROUND_EVERY === FAKE_ROUND_EVERY - 1) {
      // Never show the same forgery twice: source-check may have used it already.
      while (
        fakeCursor < scenarioFakes.length &&
        scenarioFakes[fakeCursor].id === sourceCheckSubjectId
      ) {
        fakeCursor += 1;
      }
      if (fakeCursor < scenarioFakes.length) {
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
          plain: true,
          options,
          correctIndex: options.indexOf(fake.text),
          caveat: fake.explanation,
          sourceRef: fake.sourceRef,
        };
      }
    }

    if (index % TRIVIA_ROUND_EVERY === TRIVIA_ROUND_EVERY - 1) {
      // ADR-0025: one source-check per scenario, before the ordinary trivia cycle.
      if (allowedKinds.has("source-check") && !sourceCheckUsed && sourceCheckSubjects.length > 0) {
        const subject = sourceCheckSubjects[index % sourceCheckSubjects.length];
        sourceCheckUsed = true;
        sourceCheckSubjectId = subject.quoteId;
        return buildSourceCheckRound({ roundId, index, total: pool.length, subject });
      }
      for (let attempt = 0; attempt < TRIVIA_CYCLE.length; attempt += 1) {
        const kind = TRIVIA_CYCLE[(triviaOffset + triviaCount + attempt) % TRIVIA_CYCLE.length];
        if (!allowedKinds.has(kind)) continue;
        const trivia = buildTriviaRound({
          kind,
          roundId,
          index,
          total: pool.length,
          quote,
          scenario,
          people,
        });
        if (trivia) {
          triviaCount += 1;
          return trivia;
        }
      }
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
      sourceFlag: sourceFlagFor(quote),
      takeaway: quote.takeaway,
      contrasts: contrastsFor(quote, options, pool),
      facts: factsFor(person),
      sourceRef: quote.sourceRef,
      clues,
      // A true fact the player can buy with a hint token.
      hint: hintFor(quote, person, mode, clues ?? []),
    };
  });

  // The scenario asks for more questions than the quote pool holds: top up
  // with person trivia instead of repeating quote cards.
  if (pool.length > 0) {
    for (let index = rounds.length; index < scenario.rounds; index += 1) {
      const quote = pool[(index + triviaOffset) % pool.length];
      for (let attempt = 0; attempt < TRIVIA_CYCLE.length; attempt += 1) {
        const kind = TRIVIA_CYCLE[(triviaOffset + triviaCount + attempt) % TRIVIA_CYCLE.length];
        if (!allowedKinds.has(kind)) continue;
        const trivia = buildTriviaRound({
          kind,
          roundId: `${scenario.id}-r${index + 1}`,
          index,
          total: scenario.rounds,
          quote,
          scenario,
          people,
        });
        if (trivia) {
          triviaCount += 1;
          rounds.push(trivia);
          break;
        }
      }
    }
  }

  return rounds.map((round) => ({ ...round, total: rounds.length }));
}
