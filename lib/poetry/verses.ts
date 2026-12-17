import { normalizeAnswer } from "@/lib/game/answer-matching";
import { createRng, hashSeed, shuffle } from "@/lib/prng";

/**
 * Multiple-choice "next verse" rounds. Pure and deterministic: the same poem,
 * section and line always produce the same five cards.
 */

export interface PoemSample {
  poemId: string;
  title: string;
  lines: string[];
}

export interface VerseOption {
  text: string;
  poemId: string;
  poemTitle: string;
  correct: boolean;
}

/** right-place = green, right-poem = blue, wrong-poem = red. */
export type VerseChoice = "right-place" | "right-poem" | "wrong-poem";

export interface MashupEntry {
  text: string;
  poemId: string;
  poemTitle: string;
  choice: VerseChoice;
}

export function classifyOption(option: VerseOption, currentPoemId: string): VerseChoice {
  if (option.correct) return "right-place";
  return option.poemId === currentPoemId ? "right-poem" : "wrong-poem";
}

export function buildVerseOptions(input: {
  poemId: string;
  poemTitle: string;
  sectionId: string;
  lineIndex: number;
  correctLine: string;
  samePoemLines: string[];
  otherPoems: PoemSample[];
  optionCount?: number;
}): VerseOption[] {
  const count = input.optionCount ?? 5;
  const rng = createRng(hashSeed(`${input.poemId}:${input.sectionId}:${input.lineIndex}`));
  const seen = new Set<string>();

  function claim(text: string): boolean {
    const key = normalizeAnswer(text);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  }

  claim(input.correctLine);
  const options: VerseOption[] = [
    { text: input.correctLine, poemId: input.poemId, poemTitle: input.poemTitle, correct: true },
  ];

  function take(candidates: { text: string; poemId: string; poemTitle: string }[], want: number): void {
    for (const candidate of candidates) {
      if (want <= 0 || options.length >= count) return;
      if (!claim(candidate.text)) continue;
      options.push({ ...candidate, correct: false });
      want -= 1;
    }
  }

  const samePoem = shuffle(input.samePoemLines, rng).map((text) => ({
    text,
    poemId: input.poemId,
    poemTitle: input.poemTitle,
  }));
  const otherPoems = shuffle(
    input.otherPoems.flatMap((poem) =>
      poem.lines.map((text) => ({ text, poemId: poem.poemId, poemTitle: poem.title })),
    ),
    rng,
  );

  // Balanced mix: two from the same poem, two from elsewhere.
  take(samePoem, 2);
  take(otherPoems, 2);
  take([...samePoem, ...otherPoems], count - options.length);

  return shuffle(options, rng);
}

export function accuracyPercent(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 100);
}

export function mashupTitle(poemTitle: string, accuracy: number): string {
  const label =
    accuracy >= 90
      ? "Almost the Real Thing"
      : accuracy >= 60
        ? "A Reasonable Reconstruction"
        : "A Glorious Mess";
  return `${poemTitle}: ${label}`;
}

const CHOICE_LABEL: Record<VerseChoice, string> = {
  "right-place": "right place",
  "right-poem": "right poem, wrong place",
  "wrong-poem": "wrong poem",
};

export function mashupText(input: { title: string; accuracy: number; entries: MashupEntry[] }): string {
  const correct = input.entries.filter((entry) => entry.choice === "right-place").length;
  const lines = [
    input.title,
    `Accuracy: ${input.accuracy}% (${correct} / ${input.entries.length} lines in the right place)`,
    "",
    ...input.entries.map(
      (entry, index) => `${index + 1}. ${entry.text}  [${entry.poemTitle} · ${CHOICE_LABEL[entry.choice]}]`,
    ),
    "",
  ];
  return lines.join("\n");
}
