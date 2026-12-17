# ADR-0002: Use Vitest for automated testing

**Status:** Accepted
**Date:** 2026-12-16
**Deciders:** Project owner

## Context

The most error-prone part of this game is not rendering — it is logic: answer checking with
alternate accepted spellings, score and streak math, round transitions, hint economy, and the
Verse Relay scoring order. These are pure functions and should be tested exhaustively and
quickly. Next.js scaffolds Jest by default, but the toolchain here is Vite-era and Vitest is
faster and simpler to configure for TypeScript and ESM.

## Considered Options

- **Vitest** — native ESM/TS, fast watch mode, Jest-compatible assertions, easy `jsdom` for
  component tests, integrated coverage.
- **Jest** — mature Next.js template support, but slower and needs extra transforms for ESM/TS.
- **Node's built-in test runner** — zero dependency, but weaker ecosystem for React components
  and coverage.

## Decision

Use **Vitest** as the test runner. Node environment for `lib/game` and `lib/content`; `jsdom`
for component tests. Add coverage thresholds once the engine exists.

## Consequences

**Good**

- Fast feedback while iterating on scoring and content validation rules.
- One config covers pure logic and React components.
- Content tests can assert every quote has a verified attribution and valid difficulty tags.

**Bad**

- Next.js-specific Server Component testing is still limited; those paths are covered by
  integration checks rather than unit tests.
- Two test environments (node/jsdom) need explicit per-file configuration comments.

## Implementation notes

- `vitest.config.ts` with `environment: 'node'` default and `environment: 'jsdom'` via docblock
  for component tests.
- Required test files at minimum: `scoring.test.ts`, `rounds.test.ts`, `answer-matching.test.ts`,
  `content-integrity.test.ts`, `realtime-reducer.test.ts`.

## Related decisions

- ADR-0006 (pure game engine) is what makes most of the game unit-testable.
