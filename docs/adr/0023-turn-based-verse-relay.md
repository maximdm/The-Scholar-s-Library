# ADR-0023: Make Verse Relay a turn-based next-verse game

**Status:** Accepted
**Date:** 2026-12-17
**Deciders:** Project owner

## Context

Verse Relay was a simultaneous race: every player answered the same round, speed and
accuracy scored, and a 20-second timer drove the reveal. The owner asked to replace it with
the solo Verses format: five cards per line, players taking turns, and the player with the
most verses fitted winning. The owner also decided three rule details: a miss passes the turn
while the line stays open for others, the turn-based game replaces the race, and a match runs
until the passage ends.

The relay is server-authoritative (ADR-0017): clients send commands, the engine decides
correctness and score. The change therefore had to preserve that boundary rather than move
rules into the browser.

## Decision

1. Verse Relay has one mode: turn-based next verse. The timed race is retired.
2. Each turn presents five cards built deterministically on the server from
   `buildVerseOptions` (`lib/poetry/verses.ts`): the correct next line, two lines from the
   same passage, and two from other passages.
3. Turn order follows seats. A correct pick fits one verse, advances the passage, and passes
   the turn. A miss passes the turn with the line still open and the correct answer hidden.
   When every player has missed, the line is revealed and the passage advances.
4. The match ends when the passage is exhausted. The winner is the player with the most
   fitted verses; ties keep seat order.
5. `answer` commands carry only `playerId`, `roundId` and `optionIndex`. The engine derives
   correctness, fits and the leaderboard. The contract's option bound is now 0–4.
6. Rooms prefer passages of eight or more lines so a match is longer than two turns.
7. The round clock and `TimerRing` are removed from the room UI; the turn indicator, five
   cards and the verses leaderboard replace them.

## Consequences

**Good**

- Multiplayer and solo now share one mental model and one option builder.
- Removing the timer removes latency fairness as a scoring concern.
- The engine stays authoritative and the event contract stays typed.

**Bad**

- A player who misses sees no reveal for that line, only the turn passing, which is a weaker
  feedback moment than a race reveal.
- Turn-based play is slower than the race and depends on each player acting.
- Old in-flight rooms in the jsonb store have the previous shape; they are ephemeral and are
  not migrated.

## Implementation notes

- `lib/relay/engine.ts` (turn state, steals, line advance), `lib/realtime/contract.ts`
  (five options, `playerId` on `round:start`), `lib/realtime/reducer.ts` (last reveal),
  `lib/realtime/hydrate.ts`, `components/relay/RelayRoom.tsx`.
- Longer passages added to `content/passages/verse-relay.ts`.
- Tests: `tests/relay-engine.test.ts` covers turn order, steals, all-miss advance, out-of-turn
  rejection, match end and rematch.

## Related decisions

- ADR-0006 (pure engine), ADR-0010 (scenario data), ADR-0017 (relay event contract).
