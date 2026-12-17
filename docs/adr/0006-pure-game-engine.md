# ADR-0006: Keep the game engine pure and UI-agnostic

**Status:** Accepted
**Date:** 2026-12-16
**Deciders:** Project owner

## Context

Campaign rounds and Verse Relay rounds share the same conceptual machinery: a sequence of
prompts, answer options, a timer, a score, streaks, and a reveal. They must behave identically
whether driven by a local click or a Realtime event. If scoring and transitions are embedded in
React components, tests become slow and multiplayer behavior diverges from solo behavior.

## Considered Options

- **Pure reducer/state machine in `lib/game/`** — deterministic, testable, replayable from events;
  UI is a thin renderer.
- **Logic inside React state/hooks** — convenient, but tied to rendering and hard to simulate for
  multiplayer.
- **Server-only game authority** — strong anti-cheat, but poor offline/responsive feel for solo
  campaign.

## Decision

Implement a **pure, framework-agnostic game engine**: typed state, actions, and reducers for round
flow and scoring. The campaign UI dispatches local actions; the multiplayer UI dispatches the same
actions derived from Supabase Realtime events. The server remains authoritative for score
validation in multiplayer (ADR-0003).

## Consequences

**Good**

- Exhaustive Vitest coverage of scoring, streaks, hint economy, and transitions without a DOM.
- The same engine powers solo and multiplayer, preventing behavior drift.
- Events can be replayed, which helps debug desync and idempotency.

**Bad**

- More upfront design work: state shape and action union must be defined before UI code.
- Some UI concerns (animation timing) still need a thin view-layer state.

## Implementation notes

- `lib/game/rounds.ts`, `lib/game/scoring.ts`, `lib/game/answer-matching.ts`, `lib/game/types.ts`.
- Reducers must be idempotent for a given `(state, action)` pair; include `roundId` in actions.
- Timer expiry is an action (`ROUND_TIMEOUT`) dispatched by a view-layer clock, not internal state.

## Related decisions

- ADR-0002 (Vitest), ADR-0003 (Realtime replay/idempotency).
