# ADR-0025: Teach source criticism with explicit transmission metadata and source-check rounds

**Status:** Accepted
**Date:** 2026-12-20
**Deciders:** Project owner

## Context

The library already treats attribution as evidence rather than decoration: every quote carries
`sourceRef`, `reviewedAt`, an optional `caveat` and an optional `caveatFlag` (ADR-0012, ADR-0015).
The reveal now shows that flag as a tappable glossary chip, and `spot-the-fake` rounds teach one
blunt lesson: a plausible line can have no ancient source at all.

The next educational step is subtler. Most ancient lines did not reach us in their author's own
book: they survive because someone else quoted them, often centuries later and often to disagree.
A player who can tell "survives" from "reported" is learning the actual skill of source criticism.
The owner asked to extend the fake/real round in that direction.

The obstacle is data honesty. `caveatFlag` describes the *wording*, not the *transmission*:
`translation` says the English is not the original; `paraphrase`, `pseudonymous` and `oral-canon`
say other things about the text. Only `reported` and `later-formula` reliably imply a later report,
and the **absence** of a flag does not prove that the author's work survives. Deriving a three-way
source status from `caveatFlag` at runtime would sometimes teach a false lesson, which is worse than
teaching none.

## Decision

Add the missing evidence as explicit data, then build the round on it.

1. **Add an optional `transmission` field to `QuoteSchema`**, with values:
   - `direct` — the author's work survives and the line comes from it (the English may still be a
     translation, flagged separately);
   - `reported` — known only through quotation or report by a later author;
   - `reconstructed` — an editorial reconstruction, paraphrase or later formula, not a recoverable
     original sentence.
2. **Never derive `transmission` from `caveatFlag` at runtime.** It is authored during source
   review, item by item, and may be absent. Absence means "not classified", not "direct".
3. **Add a `source-check` round kind.** It is generated only from items with an explicit
   `transmission` (plus fabricated items, which are unambiguously invented). The prompt is
   "How did this line reach us?" with three fixed options:
   - "From the author's surviving work"
   - "Through a later author's report"
   - "It was invented for this game"
4. **`reconstructed` items are excluded** from this round. They are neither direct nor a later
   report, and forcing them into one bucket would blur the lesson.
5. **The reveal shows the caveat, the flag chip and the exact source reference**, and names the
   quoting author where the source is a report.
6. **At most one source-check round per scenario**, taking the place of a trivia or fake round, and
   only in scenarios that declare the kind. Repetition is acceptable while the classified pool is
   small; a repeated line with a different framing is better than an unclassified one.
7. **A content-integrity test enforces the contract**: every source-check item is either a fake or
   has an explicit `transmission`, and no `reconstructed` item enters the pool.

Authoring `transmission` is incremental. The round ships once a scenario has enough classified
items for one round, not once all 175 quotes are classified.

## Consequences

**Good**

- The round teaches the distinction that the product already claims to care about, using evidence
  rather than vibes.
- Fakes become one branch of a real question instead of the whole lesson.
- The metadata is reusable by articles, the Atlas and future round types.

**Bad**

- A new field means more content review, and a wrong classification would be a wrong lesson.
- The classified pool will be small at first, so rounds may repeat lines.
- Three fixed options need careful labels; "surviving work" must be understood as the work's
  survival, not the English wording.

## Alternatives considered

- **Derive the answer from `caveatFlag`.** Rejected: translation is not transmission, and an
  unflagged line is not proof of direct survival.
- **Keep a separate allowlist file.** Viable, but it duplicates source truth away from the quote it
  describes; a field on the quote keeps evidence and claim together.
- **Stay with fake/real only.** Rejected as the final state: it is a good first lesson and a poor
  second one.

## Implementation notes

- `lib/content/schema.ts` (`QuoteSchema.transmission`), `lib/game/build-rounds.ts` (round
  construction), `components/game/QuizRound.tsx` (reveal), `tests/content-integrity.test.ts`
  (classification contract), quote pools under `content/quotes/`.
- No score, timer or correctness flag is added to any command or progress record.

## Related decisions

- ADR-0012 (verified attribution and caveats), ADR-0015 (evidence behind verified), ADR-0004
  (typed in-repo content), ADR-0006 (pure engine).
