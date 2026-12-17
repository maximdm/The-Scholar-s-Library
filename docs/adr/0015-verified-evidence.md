# ADR-0015: Require evidence behind the verified flag

**Status:** Accepted
**Date:** 2026-12-16
**Deciders:** Project owner (from Phase 1a recommendation #3)

## Context

ADR-0012 requires `verified: true` on every shipped quote, but a boolean alone can be set without
any evidence. With hundreds of items across 38 scenarios, that turns "verified" into a formality
and forces a re-audit later. The accuracy rules describe a **data contract**, so the contract
should carry its own proof.

## Decision

Strengthen the `QuoteSchema` (and article frontmatter) so that:

1. `verified` is `z.literal(true)` — an unverified item cannot enter the shipped dataset.
2. `sourceRef` (article/work slug or bibliographic reference) is **required**.
3. `reviewedAt` (ISO `YYYY-MM-DD`) is **required**.
4. A `caveatFlag` on the attribution requires a non-empty human-readable `caveat`.
5. `rightsStatus === "restricted"` is rejected for shipped quotes; restricted works are represented
   by a separate `RestrictedReference` (title only).
6. The same evidence fields apply to `FrontmatterSchema`, `PersonSchema`, `CollageCardSchema` and
   `PassageSchema`.

Enforcement lives in `tests/content-integrity.test.ts`, which includes negative tests proving the
schema rejects a flagged line without a caveat, `verified: false`, an empty `sourceRef`, a malformed
`reviewedAt`, and restricted quotes/cards/passages.

## Consequences

**Good**

- "Verified" now means something checkable: there is a source and a review date.
- Integrity tests exist **before** content authoring scales, so new campaigns inherit the gate.
- Source references feed the Source note panel and export source lists automatically.

**Bad**

- Every content item needs two extra fields and a status judgement at authoring time.
- Backfilling any content written before this ADR requires a real source review, not a bulk edit.

## Implementation notes

- `lib/content/schema.ts` holds the Zod contracts; `lib/content/types.ts` infers the TS types.
- Phase 1 content already conforms: `content/quotes/king-of-elements.ts`, `content/people.ts` and
  `content/thoughts/thinkers/pythagoras.mdx`.
- A future content tool must expose these fields as required inputs.

## Related decisions

- Builds on ADR-0012 (accuracy rules), ADR-0013 (rights), ADR-0004 (typed datasets),
  ADR-0007 (MDX frontmatter).
