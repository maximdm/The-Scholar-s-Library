# ADR-0010: Register campaigns and scenarios as data

**Status:** Accepted
**Date:** 2026-12-16
**Deciders:** Project owner

## Context

The owner will supply additional campaigns and scenarios over time, and has already specified four
Phase 1 scenarios across two campaigns. If scenarios are hardcoded into pages or the engine, every
new one requires code changes and risks inconsistency. The engine should treat a scenario as data:
a roster, a quote pool, question mix, unlock grants, and presentation copy.

## Considered Options

- **Typed registry module (`lib/campaign/registry.ts`)** — one typed list of campaigns/scenarios;
  TypeScript verifies every entry; no engine changes to add content.
- **Per-page hardcoded scenarios** — fast initially, but duplication and drift as content grows.
- **Database-driven registry** — flexible, but premature before authoring tools exist.

## Decision

Define a **typed, data-driven campaign/scenario registry**. Each campaign groups scenarios; each
scenario declares id, title, roster ids, quote pool ids, question kinds, round count, unlock
grants, and art/copy hooks. Routing (`app/campaign/[scenario]`) and the engine consume the registry
generically. New owner-supplied content lands as registry entries plus content files.

## Consequences

**Good**

- Adding a campaign or scenario is a content change, not an engine change.
- Unlock rules can reference stable scenario ids (ADR-0009).
- Tests can validate the entire registry: unique ids, resolvable roster, non-empty pools.

**Bad**

- Requires upfront schema discipline; ad-hoc one-off scenarios are harder to prototype.
- Registry lives in code until the Phase 3 authoring tool arrives.

## Implementation notes

- Scenario ids are stable kebab-case slugs used in URLs and unlock records.
- Registry integrity test: every roster id resolves to a thinker article or person record; every
  quote id exists; every unlock target exists.

## Related decisions

- ADR-0004 (quote datasets), ADR-0007 (articles), ADR-0009 (unlock sources).
