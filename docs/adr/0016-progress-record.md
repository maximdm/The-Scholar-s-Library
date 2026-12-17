# ADR-0016: Fix the progress record shape before auth exists

**Status:** Accepted
**Date:** 2026-12-16
**Deciders:** Project owner (from Phase 1a recommendation #4)

## Context

Phase 1 uses local-only progress (`localStorage`); Phase 2 adds auth and cloud progress. If the
`campaign_progress` shape is only designed when auth arrives, moving a guest's stars, unlocks and
missed quotes into a real profile becomes a data migration. Defining the shape now makes it a
pure merge.

Confirmed product constraints: hybrid access (ADR-0009) means progress determines which deep
article blocks are unlocked; Verse Relay is 4 players; the Collage Desk is unscored and writes
nothing to Supabase (ADR-0014).

## Decision

Define a single versioned `ProgressRecord` in `lib/progress/types.ts`:

```
schemaVersion: 1
owner: { kind: "guest", guestId } | { kind: "account", userId }
scenarios: Record<scenarioId, { stars, bestScore, completedRounds, lastPlayedAt }>
unlockedDeepBlocks: slug[]
hintTokens: Record<scenarioId, number>
missedQuotes: slug[]
updatedAt: ISO datetime
```

With these rules:

1. `schemaVersion` is a literal `1`, so any future shape change is an explicit migration.
2. The owner is a **discriminated union**, so "guest" and "identified" are never conflated.
3. `mergeProgress(guest, account)` is defined **now**: per scenario take max stars, max bestScore,
   max completedRounds and the later `lastPlayedAt`; union unlocks and missed quotes; do **not**
   add consumable hint tokens together (account value wins).
4. Storage uses one versioned key, `scholars-library:progress:v1`, and is SSR-safe.
5. Phase 2's Supabase `campaign_progress` row mirrors this shape so adoption is a merge plus a
   write, not a transformation.
6. `recordScenarioResult` and `grantUnlocks` are pure helpers; the QuizRound persists once, on
   finish. Two-star completion grants the scenario's declared unlocks.

## Consequences

**Good**

- Guest → account migration is already implemented and unit-tested before auth exists.
- The shape is small enough to store locally and large enough to cover hybrid unlocks, stars,
  streaks-to-come and missed-quote review.
- `mergeProgress` semantics (max, union, no token addition) are decided once rather than argued
  during Phase 2.

**Bad**

- Adds a schema and helpers in Phase 1 before anyone needs cloud sync.
- Any future field (achievements, cosmetic shelf state) needs a `schemaVersion` bump and a
  migration function.

## Implementation notes

- `lib/progress/types.ts` (Zod + pure helpers), `lib/progress/merge.ts`, `lib/progress/storage.ts`.
- `tests/progress.test.ts` covers best-result semantics, unlock unions, token handling and the
  merge.
- The Supabase Postgres best-practices skill must be loaded before writing the Phase 2 table
  (ADR-0003 / AGENTS.md).

## Related decisions

- ADR-0009 (hybrid access), ADR-0010 (scenario ids as stable slugs), ADR-0014 (collage writes
  nothing), ADR-0015 (evidence fields).
