# ADR-0003: Use Supabase Realtime for multiplayer rooms

**Status:** Accepted
**Date:** 2026-12-16
**Deciders:** Project owner

## Context

Verse Relay requires several browsers to share a room, see each other answer, and receive a
round reveal at the same moment. The user selected real-time rooms over async or pass-and-play.
We do not want to operate a custom WebSocket server for this phase, and we also need persistent
campaign progress and leaderboards later. Supabase offers Postgres, auth, and Realtime channels
in one hosted service, and this project's tooling already includes Supabase skills.

## Considered Options

- **Supabase Realtime channels + Postgres** — hosted, no server to run, integrates with future
  auth and progress storage; presence and broadcast are built in.
- **Custom Socket.IO / `ws` server** — full control over room state and authority, but adds a
  second deployable, scaling, and sticky-session concerns.
- **Turn-based async via shared links** — no backend, but loses the simultaneous-guess tension
  that defines the mode.

## Decision

Use **Supabase Realtime** for room presence and event broadcast, with Postgres storing room
metadata, players, rounds, and answers. The Next.js server creates and validates rooms; the
browser subscribes to the room channel. Scoring authority stays server-side (Route Handler or
Edge Function) so clients cannot award themselves points.

## Consequences

**Good**

- No custom WebSocket infrastructure; Realtime presence gives the player list for free.
- One platform later provides auth, progress persistence, and leaderboards.
- Room codes and invite links map naturally to a `rooms` row plus a channel name.

**Bad**

- Two different code paths: server for authority, browser for subscriptions. Must be disciplined
  about not trusting client-sent scores.
- Realtime has connection limits and reconnection behavior that the UI must handle gracefully.
- Vendor dependence on Supabase; migrating later means replacing the transport layer.

**Risks & mitigations**

- *Latency unfairness in a speed-scored game:* score using server receipt time, not client click
  time, and show a short synchronized countdown rather than relying on local clocks.
- *Stale or duplicate events:* make every round event carry a monotonically increasing round id
  and make reducers idempotent.

## Implementation notes

- Design the Postgres schema, indexes, and RLS policies with the Supabase Postgres best-practices
  skill **before** writing any SQL. Do not expose room state to unauthenticated clients via RLS.
- Use a `broadcast` event per round phase (`round:start`, `answer:accepted`, `round:reveal`,
  `match:end`) and `presence` for ready states.

## Related decisions

- ADR-0001 (Next.js server boundary), ADR-0006 (pure reducer can replay events).
