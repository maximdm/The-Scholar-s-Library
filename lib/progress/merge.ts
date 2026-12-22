import { ProgressRecordSchema, addDaysToKey } from "./types";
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

  // ADR-0027: daily completion unions the calendars; the streak follows the
  // side with the later anchor day. Review state follows the later review;
  // reflections keep the account's where both exist.
  const completedDays = Array.from(
    new Set([...guest.daily.completedDays, ...account.daily.completedDays]),
  )
    .sort()
    .slice(-120);
  const guestAnchor = guest.daily.completedOn || guest.daily.lastPlayedOn;
  const accountAnchor = account.daily.completedOn || account.daily.lastPlayedOn;
  // Recompute the run ending at the latest completed day so two partial
  // calendars that together make a streak are honoured.
  let recomputed = 0;
  if (completedDays.length > 0) {
    const seen = new Set(completedDays);
    let cursor = completedDays[completedDays.length - 1];
    while (seen.has(cursor)) {
      recomputed += 1;
      cursor = addDaysToKey(cursor, -1);
    }
  }
  const latestSide = accountAnchor >= guestAnchor ? account.daily : guest.daily;
  const daily = {
    ...latestSide,
    lastPlayedOn: guest.daily.lastPlayedOn > account.daily.lastPlayedOn ? guest.daily.lastPlayedOn : account.daily.lastPlayedOn,
    completedOn: guest.daily.completedOn > account.daily.completedOn ? guest.daily.completedOn : account.daily.completedOn,
    completedDays,
    streak: Math.max(recomputed, completedDays.length === 0 ? latestSide.streak : 0),
    bestStreak: Math.max(guest.daily.bestStreak, account.daily.bestStreak, recomputed),
  };

  const review = { ...guest.review };
  for (const [quoteId, incoming] of Object.entries(account.review)) {
    const existing = review[quoteId];
    if (!existing || incoming.lastReviewedAt >= existing.lastReviewedAt) {
      review[quoteId] = incoming;
    }
  }

  return ProgressRecordSchema.parse({
    schemaVersion: 3,
    owner: account.owner,
    scenarios,
    unlockedDeepBlocks: Array.from(new Set([...guest.unlockedDeepBlocks, ...account.unlockedDeepBlocks])),
    hintTokens,
    missedQuotes: Array.from(new Set([...guest.missedQuotes, ...account.missedQuotes])),
    rewards: {
      cards: Array.from(new Set([...guest.rewards.cards, ...account.rewards.cards])),
      titles: Array.from(new Set([...guest.rewards.titles, ...account.rewards.titles])),
    },
    daily,
    review,
    reflections: { ...guest.reflections, ...account.reflections },
    updatedAt: new Date().toISOString(),
  });
}
