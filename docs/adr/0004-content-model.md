# ADR-0004: Keep verified quote content as typed in-repo datasets

**Status:** Accepted
**Date:** 2026-12-16
**Deciders:** Project owner

## Context

The product lives or dies on attribution accuracy. Many popular philosophical lines are
paraphrases, translations, or later attributions ("Everything flows" reaches us through Plato;
"Man is by nature a political animal" is Aristotle but often misquoted). Content also needs
era, school, work, difficulty, acceptable-answer variants, and question-kind tags so the game
engine can generate missions. Storing this in a CMS too early would slow iteration; storing it
as untyped prose would invite errors.

## Considered Options

- **Typed TypeScript modules in `lib/content/`** — compile-time schema, easy unit tests, versioned
  with the game, no external service.
- **Supabase content tables from day one** — editable without a deploy, but slower to author and
  harder to keep historically reviewed in this phase.
- **Plain JSON files without types** — simple, but no guarantees about required fields.

## Decision

Keep all Phase 1 content in **typed TypeScript datasets** with a strict schema. Each item carries
attribution, a source/reference note, a `publicDomain` flag, era/school tags, difficulty, and the
question kinds it supports. Every attribution is checked against a primary or standard reference
and marked with a caveat when the wording is a translation or a report by a later author.

## Consequences

**Good**

- A content-integrity Vitest suite can enforce that no item ships without verified metadata.
- Mission and round generation is deterministic and testable.
- Corrections are ordinary code review, with history.

**Bad**

- Content changes require a deploy.
- Authoring more eras means editing code; acceptable at current scale, revisit in Phase 2/3.

## Implementation notes

- Separate `quotes.ts` (speaker identification) from `passages.ts` (Verse Relay next-line).
- Record translations explicitly; prefer public-domain translations and flag any jurisdiction
  caveats. The placeholder Frost lines in the generated design are illustrative only and must be
  verified or replaced before shipping.
- Add an `aliases` field for acceptable answer spellings (e.g. "Anaximenes" / "Anaximenēs").

## Related decisions

- ADR-0002 (content integrity tests), ADR-0006 (engine consumes typed content),
  ADR-0007 (long-form article prose lives in MDX, not this dataset),
  ADR-0010 (scenarios reference these quote ids).
