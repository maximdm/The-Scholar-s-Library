import { z } from "zod";
import { SlugSchema } from "@/lib/content/schema";

/**
 * ADR-0016 fixed the progress shape before auth existed; ADR-0021 bumps it to
 * v2 for cosmetic reward artifacts. Guest → account migration stays a merge.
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

export const ProgressRecordSchema = z.object({
  schemaVersion: z.literal(2),
  owner: ProgressOwnerSchema,
  scenarios: z.record(z.string(), ScenarioProgressSchema).default({}),
  unlockedDeepBlocks: z.array(SlugSchema).default([]),
  hintTokens: z.record(z.string(), z.number().int().nonnegative()).default({}),
  missedQuotes: z.array(SlugSchema).default([]),
  rewards: RewardsProgressSchema.default({ cards: [], titles: [] }),
  updatedAt: z.string().min(1),
});

export type ProgressOwner = z.infer<typeof ProgressOwnerSchema>;
export type ScenarioProgress = z.infer<typeof ScenarioProgressSchema>;
export type RewardsProgress = z.infer<typeof RewardsProgressSchema>;
export type ProgressRecordV1 = z.infer<typeof ProgressRecordV1Schema>;
export type ProgressRecord = z.infer<typeof ProgressRecordSchema>;

export function emptyProgress(owner: ProgressOwner, now = new Date().toISOString()): ProgressRecord {
  return ProgressRecordSchema.parse({
    schemaVersion: 2,
    owner,
    scenarios: {},
    unlockedDeepBlocks: [],
    hintTokens: {},
    missedQuotes: [],
    rewards: { cards: [], titles: [] },
    updatedAt: now,
  });
}

/** ADR-0021: additive migration; nothing in v1 is lost or reshaped. */
export function migrateProgressV1toV2(record: ProgressRecordV1): ProgressRecord {
  return ProgressRecordSchema.parse({
    ...record,
    schemaVersion: 2,
    rewards: { cards: [], titles: [] },
  });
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
  return ProgressRecordSchema.parse({
    ...progress,
    scenarios: { ...progress.scenarios, [scenarioId]: next },
    missedQuotes: Array.from(new Set([...keptMisses, ...(result.missedQuotes ?? [])])),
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
