# ADR-0020: Add a data-driven, unscored finale puzzle to each scenario

**Status:** Accepted
**Date:** 2026-12-17
**Deciders:** Project owner

## Context

The owner wants every scenario to end with a short puzzle (sudoku, matchstick moves, other small
games) as a climax before the summary. The quiz engine is deliberately pure and UI-agnostic
(ADR-0006), and its `RoundView`/`GameAction` contract models multiple-choice answers only. Adding
grids, notes and move validation to it would mix two unrelated state machines. Scenarios are data
(ADR-0010), so a finale cannot be bespoke page code per scenario. With 38 scenarios, authoring a
unique hand-built puzzle for each also does not scale.

Accessibility is a hard requirement: sudoku and matchstick puzzles are visually and
pointer-oriented, while the rest of the product is keyboard-operable.

## Decision

1. A finale is a separate step in the scenario flow: `quiz → finale → summary`. `QuizRound`'s
   finished screen is extracted into `ScenarioSummary`, and a `ScenarioPlay` wrapper owns the step
   machine. The scenario page keeps rendering one generic component.
2. `ScenarioDefSchema.finale` is optional:
   `{ kind: "sudoku" | "matchstick" | "lights-out", seed?: string, config?: Record<string, unknown> }`.
   The registry integrity test requires a finale for every `status: "implemented"` scenario; a
   registered scenario may omit it.
3. Puzzle logic lives in `lib/puzzles/<kind>.ts` as pure modules with a common interface:
   `generate(seed, config)`, `applyMove(state, move)`, `isSolved(state)`, `hint(state)`. No React,
   no DOM, no timers.
4. Algorithmic kinds are generated deterministically from `hash(scenario.id + seed)` with a solver
   and a uniqueness check. Kinds that cannot be generated well (matchstick) draw from a small
   hand-authored bank assigned deterministically.
5. Interaction is pointer-first (click a cell, then a number pad; select-then-place for sticks)
   with keyboard parity: arrow keys move, digits fill, Backspace clears, and grid roles and labels
   are announced. A visible "Skip finale" control is always available.
6. The finale is unscored: it never changes stars, score or streak. Solving it grants the
   scenario's reward artifacts (ADR-0021) and a perfect-solve marker; skipping forfeits those
   collectibles but not the scenario's star-based unlocks. Hints are free but cancel the perfect
   marker.
7. No timer and no penalty. Moves are idempotent and the puzzle is replayable.

## Consequences

**Good**

- A memorable end beat and a reason to replay, without touching quiz scoring.
- Pure puzzle modules are unit-testable (solvable, unique, solved detection) and reusable by any
  future surface.
- Data-driven: adding a scenario finale is a registry entry, not page code.

**Bad**

- Three puzzle engines plus accessible UI is a large slice; "other small games" invites scope
  creep, so the first release is capped at three kinds.
- Each kind needs its own accessibility review and tests.
- Difficulty tuning per scenario is manual.
- Skipping forfeits collectibles, which may frustrate players who cannot solve a puzzle. Free
  hints and the skip path bound the damage but do not remove the tension.

## Implementation notes

- `lib/puzzles/{sudoku,matchstick,lights-out}.ts` and a shared `lib/puzzles/types.ts`.
- `components/game/finale/*`; `app/campaign/[scenario]/page.tsx` renders `ScenarioPlay`.
- Tests: generator determinism and uniqueness, solver correctness, move idempotence, solved
  detection, hint invariants.
- Sudoku input: number pad plus keyboard; notes mode optional.

## Related decisions

- ADR-0006 (pure engine), ADR-0010 (scenario registry), ADR-0016 (progress), ADR-0021 (reward
  artifacts).
