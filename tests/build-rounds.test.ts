import { describe, expect, it } from "vitest";
import { getScenario } from "@/lib/campaign/registry";
import { allQuotes, fakeItems } from "@/content/quotes";
import { people } from "@/content/people";
import type { Person } from "@/lib/content/types";
import { buildRounds } from "@/lib/game/build-rounds";
import { pickDistractors } from "@/lib/game/distractors";

describe("buildRounds", () => {
  const scenario = getScenario("king-of-elements")!;
  const rounds = buildRounds(scenario, allQuotes, people);

  it("builds the scenario's round count", () => {
    expect(rounds).toHaveLength(scenario.rounds);
    expect(scenario.rounds).toBe(10);
  });

  it("always has a valid option set and correct index", () => {
    for (const round of rounds) {
      expect(round.options.length).toBeGreaterThanOrEqual(2);
      expect(new Set(round.options).size).toBe(round.options.length);
      expect(round.correctIndex).toBeGreaterThanOrEqual(0);
      expect(round.correctIndex).toBeLessThan(round.options.length);
    }
  });

  it("rotates the correct answer across slots", () => {
    expect(new Set(rounds.map((r) => r.correctIndex)).size).toBeGreaterThan(1);
  });

  it("mixes in spot-the-fake rounds when fakes exist", () => {
    const withFakes = buildRounds(scenario, allQuotes, people, fakeItems);
    const fakeRounds = withFakes.filter((r) => r.kind === "spot-the-fake");
    expect(fakeRounds).toHaveLength(2);
    const fakeTexts = new Set(
      fakeItems.filter((f) => f.scenarioIds.includes(scenario.id)).map((f) => f.text),
    );
    const usedTexts = fakeRounds.map((round) => round.options[round.correctIndex]);
    for (const text of usedTexts) {
      expect(fakeTexts.has(text)).toBe(true);
    }
    expect(new Set(usedTexts).size).toBe(usedTexts.length);
    expect(fakeRounds[0].prompt).toBe("Which line is the impostor?");
  });

  it("builds a source-check round from classified lines", () => {
    const built = buildRounds(scenario, allQuotes, people, fakeItems);
    const sourceRound = built.find((round) => round.kind === "source-check");
    expect(sourceRound).toBeDefined();
    expect(sourceRound!.options).toEqual([
      "From the author's surviving work",
      "Through a later author's report",
      "It was invented for this game",
    ]);
    const quote = allQuotes.find((q) => q.id === sourceRound!.quoteId);
    const fake = fakeItems.find((f) => f.id === sourceRound!.quoteId);
    expect(quote ?? fake).toBeDefined();
    if (quote) {
      expect(["direct", "reported"]).toContain(quote.transmission);
      expect(sourceRound!.correctIndex).toBe(quote.transmission === "direct" ? 0 : 1);
    } else {
      expect(sourceRound!.correctIndex).toBe(2);
    }
  });

  it("adds a clue ladder to alternating rounds", () => {
    const withClues = buildRounds(scenario, allQuotes, people);
    expect(withClues[0].clues).toBeUndefined();
    expect(withClues[1].clues).toBeDefined();
  });

  it("omits the era clue outside shelf mode", () => {
    const withClues = buildRounds(scenario, allQuotes, people);
    expect(withClues[1].clues?.some((clue) => clue.startsWith("Era:"))).toBe(false);
  });

  it("keeps the era clue in shelf mode", () => {
    const shelf = { ...scenario, distractorMode: "shelf" as const };
    const withClues = buildRounds(shelf, allQuotes, people);
    expect(withClues[1].clues).toContain("Era: Ancient Greece");
  });

  it("attaches a real hint that the clue ladder is not already showing", () => {
    const withPeople = buildRounds(scenario, allQuotes, people);
    for (const round of withPeople) {
      if (round.kind === "spot-the-fake" || round.kind === "source-check") continue;
      expect(round.hint, round.roundId).toBeDefined();
      expect(round.facts, round.roundId).toBeTruthy();
      expect(round.clues ?? []).not.toContain(round.hint);
      expect(round.hint).not.toContain(round.options[round.correctIndex]);
    }
  });

  it("mixes in scenario-relevant trivia rounds", () => {
    const triviaRounds = buildRounds(scenario, allQuotes, people).filter(
      (round) =>
        round.kind === "which-school" || round.kind === "which-era" || round.kind === "who-belongs",
    );
    expect(triviaRounds.length).toBeGreaterThan(0);
    for (const round of triviaRounds) {
      expect(round.options).toHaveLength(5);
      expect(new Set(round.options).size).toBe(5);
      expect(round.options[round.correctIndex]).toBeTruthy();
      expect(round.plain).toBe(true);
      expect(round.caveat).toBeTruthy();
      expect(round.facts).toBeTruthy();
    }
    const schoolRound = triviaRounds.find((round) => round.kind === "which-school");
    if (schoolRound) {
      const schools = people.map((person) => person.school).filter(Boolean);
      expect(schools).toContain(schoolRound.options[schoolRound.correctIndex]);
    }
  });

  it("draws cross-era distractors in library mode", () => {
    const withPeople = buildRounds(scenario, allQuotes, people);
    const hasCrossEra = withPeople.some((round) => {
      if (round.kind === "spot-the-fake") return false;
      const quote = allQuotes.find((q) => q.id === round.quoteId);
      if (!quote) return false;
      return round.options.some((option) => {
        const person = people.find((p) => p.name === option);
        return person !== undefined && person.era !== quote.era;
      });
    });
    expect(hasCrossEra).toBe(true);
  });

  it("never repeats an option and keeps the correct label exactly once", () => {
    for (const round of buildRounds(scenario, allQuotes, people, fakeItems)) {
      expect(new Set(round.options).size).toBe(round.options.length);
      const correct = round.options[round.correctIndex];
      expect(round.options.filter((option) => option === correct)).toHaveLength(1);
    }
  });

  it("excludes a person whose alias matches the correct label", () => {
    const quote = allQuotes.find((q) => q.id === "all-things-are-water")!;
    const impostor: Person = {
      ...people[0],
      id: "impostor",
      name: "Impostor",
      aliases: ["Thales"],
      era: "modern",
    };
    const labels = pickDistractors(quote, [...people, impostor], "wild", "test-round");
    expect(labels).not.toContain("Impostor");
  });

  it("explains a tempting wrong name with a line they actually said", () => {
    const quoteRounds = rounds.filter((round) => !round.kind);
    const withContrast = quoteRounds.find((round) => (round.contrasts?.length ?? 0) > 0);
    expect(withContrast).toBeDefined();
    for (const round of quoteRounds) {
      for (const contrast of round.contrasts ?? []) {
        expect(round.options).toContain(contrast.label);
        expect(contrast.label).not.toBe(round.options[round.correctIndex]);
        expect(contrast.note).toContain("is on record for");
        expect(allQuotes.some((quote) => quote.attribution.label === contrast.label)).toBe(true);
      }
    }
  });

  it("surfaces the authored takeaway and a source-flag glossary", () => {
    const water = rounds.find((round) => round.quoteId === "all-things-are-water");
    expect(water?.takeaway).toBeTruthy();
    const flagged = rounds.filter((round) => round.sourceFlag);
    expect(flagged.length).toBeGreaterThan(0);
    for (const round of flagged) {
      expect(round.sourceFlag?.label).toBeTruthy();
      expect(round.sourceFlag?.note).toBeTruthy();
    }
  });

  it("uses stable round ids and deterministic options", () => {
    expect(new Set(rounds.map((r) => r.roundId)).size).toBe(rounds.length);
    expect(buildRounds(scenario, allQuotes, people)).toEqual(rounds);
  });

  it("a draw seed selects a different subset of an expanded pool, deterministically", () => {
    const doubledPool = [...scenario.quotePool, ...scenario.quotePool.map((id) => `${id}-dup`)];
    const doubledQuotes = [...allQuotes, ...allQuotes.map((q) => ({ ...q, id: `${q.id}-dup` }))];
    const expanded = { ...scenario, quotePool: doubledPool };
    const first = buildRounds(expanded, doubledQuotes, people, undefined, "draw-1");
    const again = buildRounds(expanded, doubledQuotes, people, undefined, "draw-1");
    const other = buildRounds(expanded, doubledQuotes, people, undefined, "draw-2");
    expect(first).toHaveLength(scenario.rounds);
    expect(first.map((round) => round.quoteId)).toEqual(again.map((round) => round.quoteId));
    expect(first.map((round) => round.quoteId)).not.toEqual(other.map((round) => round.quoteId));
  });
});
