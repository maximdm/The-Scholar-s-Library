import { normalizeAnswer } from "@/lib/game/answer-matching";

/** Single-player "next verse" practice: pure matching, no score, no storage. */

export type LineVerdict = "correct" | "close" | "wrong";

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a) return b.length;
  if (!b) return a.length;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    previous = current;
  }
  return previous[b.length];
}

/** 0–1 similarity after case, punctuation and diacritic normalisation. */
export function lineSimilarity(input: string, expected: string): number {
  const a = normalizeAnswer(input);
  const b = normalizeAnswer(expected);
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  return 1 - levenshtein(a, b) / Math.max(a.length, b.length);
}

const CLOSE_THRESHOLD = 0.82;

export function judgeLine(input: string, expected: string): LineVerdict {
  const score = lineSimilarity(input, expected);
  if (score === 1) return "correct";
  if (score >= CLOSE_THRESHOLD) return "close";
  return "wrong";
}
