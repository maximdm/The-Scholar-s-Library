# ADR-0009: Use hybrid access for atlas content

**Status:** Accepted
**Date:** 2026-12-16
**Deciders:** Project owner

## Context

The owner chose a hybrid model: every philosopher and idea should be discoverable, but deeper
material should reward play. A fully gated atlas would undermine its value as a reference; a fully
open atlas would remove an incentive to play. Search engines also need indexable public content.

## Considered Options

- **Fully open** — best reference value, weakest game incentive.
- **Fully gated** — strongest incentive, poor discoverability and SEO.
- **Hybrid** — open summary and key idea; deep notes, full quote set, and "Scholar's notes" unlock
  through campaign progress. **Chosen.**

## Decision

Each long-form article has an **open** summary block and a **deep** block. The summary, title,
era/school tags, and related-node names are public and server-rendered. The deep block and the full
quote collection require an unlock recorded in `campaign_progress`. Unlock evaluation happens on
the server using the signed-in (or local) progress record; clients cannot self-grant.

## Consequences

**Good**

- The atlas is browsable and indexable from day one; readers always get a correct short answer.
- Playing scenarios has tangible value: full articles and primary-source excerpts.
- Unlock rules are data-driven, so future scenarios can grant new unlocks without code changes.

**Bad**

- Two content blocks per article and a rendering gate add authoring and testing overhead.
- Guest players without accounts need local progress; cross-device sync arrives with auth in Phase 2.

## Implementation notes

- `lib/unlock/rules.ts`: `unlocksFor(progress)` returns a set of deep-block ids.
- MDX `UnlockPanel` renders a clear explanation of which scenario unlocks the section, never a
  silent blank.
- Content integrity test asserts every deep block declares at least one unlock source.

## Related decisions

- ADR-0007 (article split), ADR-0010 (scenario id used as unlock source).
