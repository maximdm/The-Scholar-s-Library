import { z } from "zod";
import { SlugSchema } from "@/lib/content/schema";

/**
 * ADR-0016 fixed the progress shape before auth existed; ADR-0021 bumps it to
 * v2 for cosmetic reward artifacts; ADR-0027 bumps it to v3 for spaced-review
 * scheduling, reflections and daily-challenge completion. Guest → account
 * migration stays a merge.
 */
export const ProgressOwnerSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("guest"), guestId: z.string().min(1) }),
  z.object({ kind: z.literal("account"), userId: z.string().min(1) }),
]);

export const ScenarioProgressSchema = z.object({
  stars: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  bestScore: z.number().int().nonnegative(),
  completedRounds: z.number().int().nonnegative(),
  lastPlayedAt: z.string().min(1),
});

export const RewardsProgressSchema = z.object({
  /** Scenario ids whose picture card has been earned. */
  cards: z.array(SlugSchema).default([]),
  /** Cosmetic titles earned with the cards. */
  titles: z.array(z.string().min(1)).default([]),
});

/**
 * Additive v2 field (no version bump at the time): old records parse with the
 * default. v3 (ADR-0027) extends it with challenge completion; the streak now
 * counts completed daily challenges, with legacy visits kept as the anchor.
 */
export const DailyProgressSchema = z.object({
  /** Last visited/completed day, YYYY-MM-DD in the visitor's timezone. */
  lastPlayedOn: z.string().default(""),
  /** Consecutive-day streak ending on the anchor day below. */
  streak: z.number().int().nonnegative().default(0),
  bestStreak: z.number().int().nonnegative().default(0),
});

/** v3 (ADR-0027): challenge completion rides alongside the legacy visit anchor. */
export const DailyProgressV3Schema = DailyProgressSchema.extend({
  /** Last day the daily challenge was finished ("" = never). */
  completedOn: z.string().default(""),
  /** Recent completed days (oldest first, capped) for the streak calendar. */
  completedDays: z.array(z.string()).default([]),
});

/** Per-quote spaced-repetition state (ADR-0027). */
export const ReviewStateSchema = z.object({
  dueOn: z.string().min(1),
  intervalDays: z.number().int().min(1).max(365),
  correctStreak: z.number().int().nonnegative(),
  seenCount: z.number().int().nonnegative(),
  correctCount: z.number().int().nonnegative(),
  lastReviewedAt: z.string().min(1),
});

/** The v1 shape, kept only so existing local records can be migrated in place. */
export const ProgressRecordV1Schema = z.object({
  schemaVersion: z.literal(1),
  owner: ProgressOwnerSchema,
  scenarios: z.record(z.string(), ScenarioProgressSchema).default({}),
  unlockedDeepBlocks: z.array(SlugSchema).default([]),
  hintTokens: z.record(z.string(), z.number().int().nonnegative()).default({}),
  missedQuotes: z.array(SlugSchema).default([]),
  updatedAt: z.string().min(1),
});

export const ProgressRecordV2Schema = z.object({
  schemaVersion: z.literal(2),
  owner: ProgressOwnerSchema,
  scenarios: z.record(z.string(), ScenarioProgressSchema).default({}),
  unlockedDeepBlocks: z.array(SlugSchema).default([]),
  hintTokens: z.record(z.string(), z.number().int().nonnegative()).default({}),
  missedQuotes: z.array(SlugSchema).default([]),
  rewards: RewardsProgressSchema.default({ cards: [], titles: [] }),
  daily: DailyProgressSchema.default({ lastPlayedOn: "", streak: 0, bestStreak: 0 }),
  updatedAt: z.string().min(1),
});

export const ProgressRecordSchema = z.object({
  schemaVersion: z.literal(3),
  owner: ProgressOwnerSchema,
  scenarios: z.record(z.string(), ScenarioProgressSchema).default({}),
  unlockedDeepBlocks: z.array(SlugSchema).default([]),
  hintTokens: z.record(z.string(), z.number().int().nonnegative()).default({}),
  missedQuotes: z.array(SlugSchema).default([]),
  rewards: RewardsProgressSchema.default({ cards: [], titles: [] }),
  daily: DailyProgressV3Schema.default({
    lastPlayedOn: "",
    streak: 0,
    bestStreak: 0,
    completedOn: "",
    completedDays: [],
  }),
  review: z.record(z.string(), ReviewStateSchema).default({}),
  reflections: z.record(z.string(), z.string().max(500)).default({}),
  updatedAt: z.string().min(1),
});

export type ProgressOwner = z.infer<typeof ProgressOwnerSchema>;
export type ScenarioProgress = z.infer<typeof ScenarioProgressSchema>;
export type RewardsProgress = z.infer<typeof RewardsProgressSchema>;
export type DailyProgress = z.infer<typeof DailyProgressV3Schema>;
export type ReviewState = z.infer<typeof ReviewStateSchema>;
export type ProgressRecordV1 = z.infer<typeof ProgressRecordV1Schema>;
export type ProgressRecordV2 = z.infer<typeof ProgressRecordV2Schema>;
export type ProgressRecord = z.infer<typeof ProgressRecordSchema>;

export function emptyProgress(owner: ProgressOwner, now = new Date().toISOString()): ProgressRecord {
  return ProgressRecordSchema.parse({
    schemaVersion: 3,
    owner,
    scenarios: {},
    unlockedDeepBlocks: [],
    hintTokens: {},
    missedQuotes: [],
    rewards: { cards: [], titles: [] },
    daily: { lastPlayedOn: "", streak: 0, bestStreak: 0, completedOn: "", completedDays: [] },
    review: {},
    reflections: {},
    updatedAt: now,
  });
}

/** ADR-0021: additive migration; nothing in v1 is lost or reshaped. */
export function migrateProgressV1toV2(record: ProgressRecordV1): ProgressRecordV2 {
  return ProgressRecordV2Schema.parse({
    ...record,
    schemaVersion: 2,
    rewards: { cards: [], titles: [] },
  });
}

/**
 * ADR-0027: v2 → v3. Legacy missed quotes become due immediately (day = the
 * record's last update); the daily visit anchor is preserved as history but
 * does not masquerade as a completed challenge.
 */
export function migrateProgressV2toV3(
  record: ProgressRecordV2,
  now = new Date().toISOString(),
): ProgressRecord {
  const day = record.daily.lastPlayedOn || dailyKey(new Date(now));
  const review: Record<string, ReviewState> = {};
  for (const quoteId of Array.from(new Set(record.missedQuotes))) {
    review[quoteId] = {
      dueOn: day,
      intervalDays: 1,
      correctStreak: 0,
      seenCount: 1,
      correctCount: 0,
      lastReviewedAt: record.updatedAt,
    };
  }
  return ProgressRecordSchema.parse({
    ...record,
    schemaVersion: 3,
    daily: {
      ...record.daily,
      completedOn: "",
      completedDays: record.daily.lastPlayedOn ? [record.daily.lastPlayedOn] : [],
    },
    review,
    reflections: {},
  });
}

/** One reviewed quote answer feeding the spaced-repetition schedule (ADR-0027). */
export interface ReviewOutcome {
  quoteId: string;
  correct: boolean;
  hintUsed?: boolean;
}

/** Due-date ladder in days: miss → tomorrow, then 3, 7, 14, 30, 60. */
export const REVIEW_INTERVALS = [1, 3, 7, 14, 30, 60] as const;

function nextReviewState(previous: ReviewState | undefined, outcome: ReviewOutcome, day: string, now: string): ReviewState {
  const seenCount = (previous?.seenCount ?? 0) + 1;
  const correctCount = (previous?.correctCount ?? 0) + (outcome.correct ? 1 : 0);
  if (outcome.correct && !outcome.hintUsed) {
    const correctStreak = (previous?.correctStreak ?? 0) + 1;
    const intervalDays = REVIEW_INTERVALS[Math.min(correctStreak, REVIEW_INTERVALS.length - 1)];
    return {
      dueOn: addDaysToKey(day, intervalDays),
      intervalDays,
      correctStreak,
      seenCount,
      correctCount,
      lastReviewedAt: now,
    };
  }
  return {
    dueOn: addDaysToKey(day, 1),
    intervalDays: 1,
    correctStreak: 0,
    seenCount,
    correctCount,
    lastReviewedAt: now,
  };
}

function applyOutcomesToReview(
  review: Record<string, ReviewState>,
  outcomes: readonly ReviewOutcome[],
  day: string,
  now: string,
): Record<string, ReviewState> {
  const next = { ...review };
  for (const outcome of outcomes) {
    if (!outcome.quoteId) continue;
    next[outcome.quoteId] = nextReviewState(next[outcome.quoteId], outcome, day, now);
  }
  return next;
}

function syncMissedWithOutcomes(missed: string[], outcomes: readonly ReviewOutcome[]): string[] {
  const next = new Set(missed);
  for (const outcome of outcomes) {
    if (outcome.correct) next.delete(outcome.quoteId);
    else next.add(outcome.quoteId);
  }
  return Array.from(next);
}

/** Applies review outcomes and keeps the legacy missed list in step (ADR-0027). */
export function applyReviewOutcomes(
  progress: ProgressRecord,
  outcomes: readonly ReviewOutcome[],
  day = dailyKey(),
  now = new Date().toISOString(),
): ProgressRecord {
  return ProgressRecordSchema.parse({
    ...progress,
    review: applyOutcomesToReview(progress.review, outcomes, day, now),
    missedQuotes: syncMissedWithOutcomes(progress.missedQuotes, outcomes),
    updatedAt: now,
  });
}

/** Quote ids due on or before `day`, earliest first (ADR-0027). */
export function dueReviewQuoteIds(progress: ProgressRecord, day = dailyKey()): string[] {
  return Object.entries(progress.review)
    .filter(([, state]) => state.dueOn <= day)
    .sort((a, b) => a[1].dueOn.localeCompare(b[1].dueOn) || a[1].intervalDays - b[1].intervalDays)
    .map(([quoteId]) => quoteId);
}

/** Stores (or clears, when blank) a player's argument-back note for a quote. */
export function recordReflection(
  progress: ProgressRecord,
  quoteId: string,
  text: string,
  now = new Date().toISOString(),
): ProgressRecord {
  const reflections = { ...progress.reflections };
  const trimmed = text.trim().slice(0, 500);
  if (trimmed) reflections[quoteId] = trimmed;
  else delete reflections[quoteId];
  return ProgressRecordSchema.parse({ ...progress, reflections, updatedAt: now });
}

export function recordScenarioResult(
  progress: ProgressRecord,
  scenarioId: string,
  result: {
    stars: 0 | 1 | 2 | 3;
    score: number;
    completedRounds: number;
    missedQuotes?: string[];
    /** Quote ids (or legacy round ids) answered correctly since the last miss. */
    clearedQuotes?: string[];
    /** Spaced-repetition outcomes for identify-speaker rounds (ADR-0027). */
    reviewOutcomes?: ReviewOutcome[];
    reviewDay?: string;
  },
  now = new Date().toISOString(),
): ProgressRecord {
  const previous = progress.scenarios[scenarioId];
  const next: ScenarioProgress = {
    stars: Math.max(previous?.stars ?? 0, result.stars) as 0 | 1 | 2 | 3,
    bestScore: Math.max(previous?.bestScore ?? 0, result.score),
    completedRounds: Math.max(previous?.completedRounds ?? 0, result.completedRounds),
    lastPlayedAt: now,
  };
  const cleared = new Set(result.clearedQuotes ?? []);
  const keptMisses = progress.missedQuotes.filter((id) => !cleared.has(id));
  const reviewOutcomes = result.reviewOutcomes ?? [];
  return ProgressRecordSchema.parse({
    ...progress,
    scenarios: { ...progress.scenarios, [scenarioId]: next },
    missedQuotes: syncMissedWithOutcomes(
      Array.from(new Set([...keptMisses, ...(result.missedQuotes ?? [])])),
      reviewOutcomes,
    ),
    review: applyOutcomesToReview(progress.review, reviewOutcomes, result.reviewDay ?? dailyKey(new Date(now)), now),
    updatedAt: now,
  });
}

export function grantUnlocks(progress: ProgressRecord, blockIds: string[]): ProgressRecord {
  return ProgressRecordSchema.parse({
    ...progress,
    unlockedDeepBlocks: Array.from(new Set([...progress.unlockedDeepBlocks, ...blockIds])),
  });
}

/** ADR-0021: idempotent, cosmetic only; never affects access or scoring. */
export function grantScenarioRewards(
  progress: ProgressRecord,
  rewards: { cards?: string[]; titles?: string[] },
): ProgressRecord {
  return ProgressRecordSchema.parse({
    ...progress,
    rewards: {
      cards: Array.from(new Set([...progress.rewards.cards, ...(rewards.cards ?? [])])),
      titles: Array.from(new Set([...progress.rewards.titles, ...(rewards.titles ?? [])])),
    },
  });
}

/** Day key (YYYY-MM-DD) for a Date in the visitor's own timezone. */
export function dailyKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

/** Adds whole days to a YYYY-MM-DD key in local time (no UTC drift). */
export function addDaysToKey(day: string, days: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return dailyKey(new Date(y, m - 1, d + days));
}

function previousDayKey(day: string): string {
  return addDaysToKey(day, -1);
}

/**
 * Records one visit to the daily quote page. Idempotent within the same day.
 * Kept for the legacy visit anchor; the streak itself is now earned by
 * `recordDailyChallenge` (ADR-0027).
 */
export function recordDailyPlay(
  progress: ProgressRecord,
  day = dailyKey(),
  now = new Date().toISOString(),
): ProgressRecord {
  const { daily } = progress;
  if (daily.lastPlayedOn === day) return progress;
  const streak = daily.lastPlayedOn === previousDayKey(day) ? daily.streak + 1 : 1;
  return ProgressRecordSchema.parse({
    ...progress,
    daily: { ...daily, lastPlayedOn: day, streak, bestStreak: Math.max(daily.bestStreak, streak) },
    updatedAt: now,
  });
}

function dailyAnchor(daily: DailyProgress): string {
  return daily.completedOn || daily.lastPlayedOn;
}

/** The streak still alive on `day`: yesterday's anchor counts, older does not. */
export function currentDailyStreak(progress: ProgressRecord, day = dailyKey()): number {
  const anchor = dailyAnchor(progress.daily);
  return anchor === day || anchor === previousDayKey(day) ? progress.daily.streak : 0;
}

/**
 * Records finishing the daily challenge (ADR-0027). Idempotent per day; a
 * legacy visit recorded today keeps its streak rather than resetting it.
 */
export function recordDailyChallenge(
  progress: ProgressRecord,
  day = dailyKey(),
  now = new Date().toISOString(),
): ProgressRecord {
  const { daily } = progress;
  if (daily.completedOn === day) return progress;
  const anchor = dailyAnchor(daily);
  const streak =
    anchor === day
      ? Math.max(daily.streak, 1)
      : anchor === previousDayKey(day)
        ? daily.streak + 1
        : 1;
  const completedDays = Array.from(new Set([...daily.completedDays, day])).sort().slice(-120);
  return ProgressRecordSchema.parse({
    ...progress,
    daily: {
      ...daily,
      lastPlayedOn: day > daily.lastPlayedOn ? day : daily.lastPlayedOn,
      streak,
      bestStreak: Math.max(daily.bestStreak, streak),
      completedOn: day,
      completedDays,
    },
    updatedAt: now,
  });
}
