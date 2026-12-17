# ADR-0021: Grant per-scenario reward artifacts (picture card and title)

**Status:** Accepted
**Date:** 2026-12-17
**Deciders:** Project owner

## Context

The owner wants each scenario to unlock a picture of its own, plus a title and a card, granted for
finishing the finale. `ProgressRecord` (ADR-0016) currently stores stars, deep-block unlocks, hint
tokens and missed quotes. It has no artifact or cosmetic fields, and ADR-0016 states that any
future field needs a `schemaVersion` bump and a migration. Art is subject to the rights policy
(ADR-0013): only public-domain or cleared material, with attribution. The Collage Desk already has
a card model (ADR-0014), but it is a separate unscored surface and should not be coupled to this
reward system.

## Decision

1. `content/rewards/scenarios.ts` defines one `ScenarioReward` per scenario:
   `{ scenarioId, title, card: { imageSrc, alt, kind: "emblem" | "illustration", credit, license, source, rightsStatus } }`.
   Every implemented scenario must have one; a scenario without final art uses a procedural
   emblem.
2. Art lives in `public/images/rewards/<scenario>.{svg,webp}`. Free stock must be CC0/public
   domain or clearly cleared; generated art records the tool and its terms in `credit`. Every
   image has `alt` text. Restricted material is excluded.
3. `ProgressRecord` moves to `schemaVersion: 2` with:
   ```
   rewards: { cards: scenarioId[], titles: string[] }
   ```
   A pure `migrateProgressV1toV2` adds empty arrays. Storage reads v1, migrates, and writes v2
   under `scholars-library:progress:v2`; `mergeProgress` unions both arrays.
4. `grantScenarioRewards(progress, { cards, titles })` is pure and idempotent. The card and title
   are granted when the finale is solved (ADR-0020). Skipping the finale grants neither, but never
   removes star-based unlocks.
5. Titles are cosmetic. They never affect access, scoring or unlocks.
6. Earned cards appear on the scenario summary and in a collection section on the campaign hub;
   locked entries show a silhouette and the scenario title. A dedicated Cabinet page is out of
   scope for this record.
7. The reward card is intentionally not the Collage Desk's `CollageCard` type.

## Consequences

**Good**

- A lasting, visible reward that fits the library/artifact metaphor.
- The v2 record is the natural home for future achievements and cosmetics.
- Rights and alt text live in the manifest, so art QA becomes a schema check.

**Bad**

- A schema bump and migration in Phase 1; every stored record must keep parsing.
- 38 images mean real art and rights work; placeholders may live for a while.
- Cosmetic fields add surface area to the progress merge and its tests.
- Forfeiting a card by skipping a puzzle may feel punitive; it is recoverable by replay.

## Implementation notes

- `lib/progress/types.ts` (v2 schema, migration, grant helper), `lib/progress/merge.ts`,
  `lib/progress/storage.ts` (v1 read → v2 write).
- `content/rewards/scenarios.ts` manifest; `public/images/rewards/`.
- Tests: every implemented scenario has a reward; rights fields non-empty; v1→v2 migration
  round-trip; merge unions; grant idempotence.

## Related decisions

- ADR-0013 (rights policy), ADR-0014 (Collage card stays separate), ADR-0016 (extended, not
  superseded), ADR-0020 (finale grants rewards).
