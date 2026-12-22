# ADR-0027: ProgressRecord v3 — spaced review, reflections and daily completion

**Status:** Accepted
**Date:** 2026-12-22
**Deciders:** Owner (scope confirmed in the 2026-12-22 recommendations pass), implementing agent

## Context

ADR-0016 fixed the versioned progress shape and required any future field to arrive as an explicit
version bump with a migration. Three features now need durable per-player state inside that one
record (never a second store, per the agent guidance):

1. **Spaced repetition** — a missed-quote list without due dates cannot schedule reviews.
2. **Argument-back reflections** — short player notes attached to quotes.
3. **Daily challenge completion** — the streak should be earned by finishing the challenge, not by
   visiting the page, and a streak calendar needs the completed days.

## Decision

Bump `ProgressRecord` to `schemaVersion: 3` with three additive fields:

- `review: Record<quoteId, { dueOn, intervalDays, correctStreak, seenCount, correctCount, lastReviewedAt }>`
  — a 1/3/7/14/30/60-day ladder: a miss or a hinted correct answer resets to due-tomorrow; an
  unhinted correct answer advances one rung.
- `reflections: Record<quoteId, string>` — argument-back notes, capped at 500 characters.
- `daily.completedOn` / `daily.completedDays` — challenge completion replaces the visit anchor as
  the streak source; `lastPlayedOn` is retained so v2 records migrate without losing their run.

Migrations are pure and chained: `migrateProgressV1toV2` (unchanged) then `migrateProgressV2toV3`,
which seeds review state from the legacy missed list (due immediately) and preserves the daily
anchor as history without claiming a challenge was completed. Storage reads v3, then v2, then v1,
migrating forward on first read under the v3 key. Progress backups of v2 records migrate on import.

`mergeProgress` semantics for the new fields: review state follows the later `lastReviewedAt`;
reflections keep the account's text where both exist; daily days union (capped at 120), the streak
follows the later anchor day, and `bestStreak` takes the max. The legacy `missedQuotes` list is
kept in step with review outcomes so existing consumers keep working.

## Consequences

**Good**
- One store, one merge story: guest → account sync (ADR-0016) covers the new fields by construction.
- Old records and old backups upgrade in place; nothing a player earned is lost.
- The ladder is small enough to reason about and test purely.

**Bad**
- The record grows; reflections are the only free-text field and rely on the 500-character cap.
- Two streak anchors (visit vs completion) coexist during the transition; `currentDailyStreak`
  resolves precedence in one place.

## Implementation notes

- `lib/progress/types.ts`: v2 schema retained verbatim as `ProgressRecordV2Schema`;
  `applyReviewOutcomes`, `dueReviewQuoteIds`, `recordReflection`, `recordDailyChallenge` and
  `currentDailyStreak` are the pure helpers. `recordScenarioResult` accepts optional
  `reviewOutcomes` so scenario play feeds the same schedule.
- `lib/progress/storage.ts`: key chain v3 → v2 → v1 with forward migration on read.
- `lib/progress/backup.ts`: v2 backups migrate on import.
- Tests: `tests/progress.test.ts` (ladder, idempotency, merge), `tests/progress-storage.test.ts`
  (v1 and v2 keys migrate to v3 on read).

## Related decisions

- Extends [ADR-0016](0016-progress-record.md) (shape) and [ADR-0021](0021-scenario-reward-artifacts.md)
  (v2 fields); cloud storage for the record mirrors this schema per ADR-0016 rule 5.
