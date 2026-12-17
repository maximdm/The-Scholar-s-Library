# ADR-0019: Draw speaker-round distractors from the global thinker pool

**Status:** Accepted
**Date:** 2026-12-17
**Deciders:** Project owner

## Context

`buildRounds` (`lib/game/build-rounds.ts`) builds each speaker round's four options as the
correct attribution label plus the quote's hand-authored `distractors` (`content/quotes/*.ts`).
Those lists are mostly drawn from the scenario roster, so the wrong answers come from the same
period as the right one. The owner wants the wrong cards to come from all philosophers while the
correct answer stays the period's thinker: the round should test knowledge of the library, not
process-of-elimination inside one campaign.

Two existing behaviours make a naive change wrong:

1. `cluesFor` always emits `Era: <era>`. If the three wrong options come from other eras, that
   clue alone identifies the answer.
2. Option labels are strings. A global pool can contain a person whose `name` or `aliases` equals
   the correct label, producing a duplicate or an unanswerable round.

`buildRounds` runs on the server (`app/campaign/[scenario]/page.tsx`), so selection must be
deterministic; `Math.random` would break tests and any future client-side replay.

## Decision

1. Add `distractorMode: "shelf" | "library" | "wild"` to `ScenarioDefSchema`, default `"library"`.
   `shelf` reproduces today's behaviour and stays available. The scenario page may let the player
   override the mode for the session; it is not persisted in `ProgressRecord`.
2. Build the pool from `content/people.ts` (every authored `Person`), excluding the correct person
   by `id` and any person whose `name` or `aliases` normalise to the correct label. Deduplicate
   normalised labels.
3. Select exactly three unique wrong labels, weighted per mode:
   - `shelf`: same era as the quote, using authored `quote.distractors` first.
   - `library`: one near-miss (same school, else same era, else same region), one adjacent era,
     one wildcard.
   - `wild`: uniform across the pool.
4. Seed selection with `hash(roundId + mode)` through a small pure PRNG in `lib/game/prng.ts`.
   No clocks and no randomness at render time.
5. Clue ladders omit `Era:` in `library` and `wild`; era remains a clue only in `shelf`. School,
   lifespan and initial-letter clues stay.
6. The correct answer remains the quote's attributed thinker, not "the period": thematic
   scenarios are cross-era, and some period scenarios include thinkers outside their nominal span.
7. `spot-the-fake` rounds are unchanged; they use quote text, not names.

## Consequences

**Good**

- Removes elimination-by-period and rewards broader recognition.
- No per-quote authoring burden: the pool grows automatically as people records are added.
- Difficulty is a data/UX choice, so the easier mode is never lost.

**Bad**

- Plausibility drops: a wildly anachronistic name can make a round trivial through rough era
  knowledge. Weighting mitigates this but cannot remove it.
- The pool is only as large as the authored `people` records, so variety is limited until more
  thinkers are authored.
- Removing the era clue makes `library`/`wild` harder than today; tests must pin both clue
  policies.
- Authored distractor lists become dead content in the new modes (retained for `shelf`).

## Implementation notes

- New pure module `lib/game/distractors.ts`; `buildRounds` consumes it.
- `lib/content/schema.ts` gains the enum field with a default; `registry.ts` needs no per-scenario
  edit.
- Tests in `tests/build-rounds.test.ts`: determinism for a fixed roundId, three unique wrong
  labels, correct label exactly once, alias exclusion, and the era clue present only in `shelf`.

## Related decisions

- ADR-0006 (pure engine), ADR-0010 (scenario data), ADR-0012 (aliases and verified attribution).
