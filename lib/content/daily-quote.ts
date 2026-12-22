import { allQuotes } from "@/content/quotes";
import type { Quote } from "./types";

/** Deterministic quote-of-the-day: same UTC date, same quote, everywhere. */
export function getDailyQuote(date: Date = new Date()): Quote {
  const key = date.toISOString().slice(0, 10);
  let hash = 0;
  for (const char of key) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return allQuotes[hash % allQuotes.length];
}
