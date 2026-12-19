import type { CollageFilters } from "./shuffle";

export interface DailyTheme {
  label: string;
  filters: CollageFilters;
}

const THEMES: DailyTheme[] = [
  { label: "The Empiricists", filters: { school: "Empiricism" } },
  { label: "The Rationalists", filters: { school: "Rationalism" } },
  { label: "Stoic voices", filters: { school: "Stoicism" } },
  { label: "Ancient Greece", filters: { era: "ancient-greece" } },
  { label: "The Enlightenment", filters: { era: "enlightenment" } },
  { label: "Fragments only", filters: { kind: "fragment" } },
  { label: "Ideas and schools", filters: { kind: "idea" } },
  { label: "The Middle Ages", filters: { era: "medieval" } },
];

/** YYYY-MM-DD in the visitor's own timezone. */
function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

function dayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
}

/** A deterministic seed for the date: everyone gets the same deal on the same day. */
export function dailySeed(date = new Date()): number {
  let hash = 2166136261;
  for (const char of dayKey(date)) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** The theme rotates daily; it is a starting point, not a rule. */
export function dailyTheme(date = new Date()): DailyTheme {
  const index = ((dayNumber(date) % THEMES.length) + THEMES.length) % THEMES.length;
  return THEMES[index];
}
