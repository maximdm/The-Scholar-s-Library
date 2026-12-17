# ADR-0017: Use a typed, server-authoritative Realtime event contract

**Status:** Accepted
**Date:** 2026-12-16
**Deciders:** Project owner (from M3 implementation)

## Context

ADR-0003 decided on Supabase Realtime rooms, presence/broadcast and server-side score authority,
but left the event shape in prose (`round:start`, `answer:accepted`, `round:reveal`, `match:end`).
Multiplayer desync bugs and "client self-grants a score" both come from an ambiguous contract.
Realtime Replay went GA on 2026-12-11, which makes replay/idempotency a first-class requirement.

## Decision

1. **One typed contract** in `lib/realtime/contract.ts`, with Zod schemas:
   - `RelayCommand` (client → server): `join`, `ready`, `start`, `answer`, `reveal`, `rematch`.
     A command **never** contains a score, a receipt timestamp or a correctness flag.
   - `RelayEvent` (server → client): `lobby:update`, `round:start`, `answer:accepted`,
     `round:reveal`, `match:end`, `match:reset`. Every event carries `eventId`, `roomCode` and
     `serverAt`.
2. **Single command endpoint** `POST /api/rooms/[code]/actions`; all state changes go through
   `applyCommand` in `lib/relay/engine.ts`, which uses `ctx.now` (the server clock) for
   `receivedAt`. The browser reducer in `lib/realtime/reducer.ts` only renders events and never
   computes points.
3. **Idempotency** is enforced twice: `eventId` dedupe in the reducer plus `roundId`/`lastRoundIndex`
   guards, so Replay and duplicate or out-of-order delivery are safe.
4. **Server publish** uses `channel.httpSend()` with `persist` on a **private** channel
   `room:<CODE>`; no persistent server WebSocket. RLS policies on `realtime.messages` (SELECT to
   join/replay, INSERT with `extension in ('broadcast','persistence')` to send/store) are in
   `supabase/migrations/0001_verse_relay.sql`.
5. **Client** subscribes with `broadcast: { ack: true, replay: { since, limit } }` after anonymous
   sign-in and `realtime.setAuth()`. When Supabase env vars are absent, a polling fallback reads
   the same authoritative Route Handler, so the UI is fully testable locally.
6. **Passage packs** are `public-domain`/`cleared` only (ADR-0013), with translation year and
   `sourceRef`, verified by `PassageSchema` and the integrity tests.

## Consequences

**Good**

- Client and server compile against one contract; schema validation rejects malformed payloads.
- No client can self-grant a score; every point derives from the server's `receivedAt`.
- Replay handles reconnect and late joiners; the reducer is deterministic and unit-tested.
- Local polling fallback means M3 can be verified without Supabase credentials.

**Bad**

- Adds a contract layer, command endpoint and reducer beyond the minimal Supabase integration.
- Private channels require anonymous sign-ins and RLS on `realtime.messages` (setup burden in
  `docs/SUPABASE_SETUP.md`).
- Phase 1 authoritative state lives in a single jsonb `relay_room_state` row written by the secret
  key; the normalised `rooms`/`rounds`/`answers` tables are the Phase 2 analytics schema, so a
  multi-instance deployment needs the store adapter completed.

## Implementation notes

- Pinned `@supabase/supabase-js` at `2.120.1` for Replay/persist (`httpSend` + `persist`).
- Realtime schema is locked down (2026-07-14) but `realtime.messages` RLS still works.
- Tables are not auto-exposed to the Data API (2026-04-28); the migration grants SELECT explicitly
  and revokes client access to `relay_room_state`.

## Related decisions

- Builds on ADR-0003, ADR-0006 (pure engine), ADR-0012/0013 (accuracy & rights),
  ADR-0016 (progress record), ADR-0011 (vendored map, unrelated to relay but same env discipline).
