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
  /** The line that should have come next, shown in parentheses after a miss. */
  correctText: string;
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

const AUTO_ADVANCE_BASE = 1100;
const AUTO_ADVANCE_PER_CHAR = 18;
const AUTO_ADVANCE_MAX = 3400;

/**
 * How long to leave the verdict on screen before moving on, long enough to
 * finish typing the chosen line but short enough to keep the round flowing.
 */
export function autoAdvanceDelay(text: string): number {
  return Math.min(AUTO_ADVANCE_MAX, AUTO_ADVANCE_BASE + text.length * AUTO_ADVANCE_PER_CHAR);
}

/** How many of the most recent entries were in the right place, consecutively. */
export function currentStreak(entries: MashupEntry[]): number {
  let streak = 0;
  for (let index = entries.length - 1; index >= 0 && entries[index].choice === "right-place"; index -= 1) {
    streak += 1;
  }
  return streak;
}

/** The newest `limit` entries, or all of them when the reader expands the trail. */
export function trailWindow<T>(
  items: T[],
  limit: number,
  showAll: boolean,
): { visible: T[]; hidden: number } {
  if (showAll || items.length <= limit) return { visible: items, hidden: 0 };
  return { visible: items.slice(-limit), hidden: items.length - limit };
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

/** The player's poem: their pick, with the real next line in parentheses after a miss. */
export function mashupLine(entry: MashupEntry): string {
  if (entry.choice === "right-place" || !entry.correctText) return entry.text;
  return `${entry.text} (${entry.correctText})`;
}

export function mashupText(input: { title: string; accuracy: number; entries: MashupEntry[] }): string {
  const correct = input.entries.filter((entry) => entry.choice === "right-place").length;
  return [
    input.title,
    `Accuracy: ${input.accuracy}% (${correct} / ${input.entries.length} lines in the right place)`,
    "",
    ...input.entries.map(mashupLine),
    "",
  ].join("\n");
}
