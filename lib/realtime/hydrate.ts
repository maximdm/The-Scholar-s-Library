import type { RoomState } from "@/lib/relay/engine";
import type { RelayEvent } from "./contract";

/**
 * Reconstruct a renderable event log from the authoritative jsonb RoomState.
 * Used by `GET /api/rooms/[code]` in Supabase mode (where there is no local event log)
 * and whenever Realtime delivery/replay is unavailable. Pure and deterministic.
 */
export function hydrateEventsFromState(state: RoomState): RelayEvent[] {
  const serverAt = new Date(state.updatedAt).toISOString();
  let n = 0;
  const id = () => `${state.code}-hydrate-${state.eventSeq}-${n++}`;
  const events: RelayEvent[] = [
    {
      type: "lobby:update",
      eventId: id(),
      roomCode: state.code,
      serverAt,
      hostId: state.hostId,
      players: state.players.map((p) => ({
        id: p.id, name: p.name, avatar: p.avatar, seat: p.seat, ready: p.ready,
      })),
    },
  ];

  const round = state.rounds[state.currentRoundIndex];
  if (round && state.status !== "waiting") {
    events.push({
      type: "round:start",
      eventId: id(),
      roomCode: state.code,
      serverAt,
      roundId: round.id,
      index: round.index,
      total: round.total,
      lines: round.lines,
      options: round.options,
      playerId: round.playerId,
      startedAt: round.startedAt,
    });
    for (const answer of round.answers) {
      events.push({
        type: "answer:accepted",
        eventId: id(),
        roomCode: state.code,
        serverAt,
        roundId: round.id,
        playerId: answer.playerId,
        optionIndex: answer.optionIndex,
        correct: answer.optionIndex === round.correctIndex,
        receivedAt: answer.receivedAt,
        order: answer.order,
      });
    }
    const leaderboard = state.players
      .map((p) => ({ playerId: p.id, name: p.name, score: p.fits, streak: 0 }))
      .sort((a, b) => b.score - a.score);
    if (round.revealed) {
      events.push({
        type: "round:reveal",
        eventId: id(),
        roomCode: state.code,
        serverAt,
        roundId: round.id,
        correctIndex: round.correctIndex,
        source: round.source,
        deltas: [],
        leaderboard,
      });
    }
    if (state.status === "finished") {
      events.push({
        type: "match:end",
        eventId: id(),
        roomCode: state.code,
        serverAt,
        leaderboard,
      });
    }
  }

  return events;
}
