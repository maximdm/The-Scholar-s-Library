import { ProgressRecordSchema } from "./types";
import type { ProgressRecord, ScenarioProgress } from "./types";

/**
 * Phase 2 migration helper: merge a guest's local progress into an identified account.
 * Per-scenario the better result wins (max stars, max best score, max completed rounds),
 * the later `lastPlayedAt` wins, unlocks, missed quotes and reward artifacts are unioned,
 * and consumable hint tokens are NOT added together — the account's value wins where both exist.
 */
export function mergeProgress(guest: ProgressRecord, account: ProgressRecord): ProgressRecord {
  if (guest.owner.kind !== "guest") throw new Error("mergeProgress expects a guest record first");
  if (account.owner.kind !== "account") throw new Error("mergeProgress expects an account record second");

  const scenarios: Record<string, ScenarioProgress> = { ...guest.scenarios };
  for (const [id, incoming] of Object.entries(account.scenarios)) {
    const existing = scenarios[id];
    scenarios[id] = existing
      ? {
          stars: Math.max(existing.stars, incoming.stars) as 0 | 1 | 2 | 3,
          bestScore: Math.max(existing.bestScore, incoming.bestScore),
          completedRounds: Math.max(existing.completedRounds, incoming.completedRounds),
          lastPlayedAt:
            incoming.lastPlayedAt > existing.lastPlayedAt ? incoming.lastPlayedAt : existing.lastPlayedAt,
        }
      : incoming;
  }

  const hintTokens = { ...guest.hintTokens };
  for (const [id, value] of Object.entries(account.hintTokens)) hintTokens[id] = value;

  return ProgressRecordSchema.parse({
    schemaVersion: 2,
    owner: account.owner,
    scenarios,
    unlockedDeepBlocks: Array.from(new Set([...guest.unlockedDeepBlocks, ...account.unlockedDeepBlocks])),
    hintTokens,
    missedQuotes: Array.from(new Set([...guest.missedQuotes, ...account.missedQuotes])),
    rewards: {
      cards: Array.from(new Set([...guest.rewards.cards, ...account.rewards.cards])),
      titles: Array.from(new Set([...guest.rewards.titles, ...account.rewards.titles])),
    },
    updatedAt: new Date().toISOString(),
  });
}
