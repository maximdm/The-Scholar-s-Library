import { RelayEventSchema } from "./contract";
import type { BotLevel, RelayEvent } from "./contract";

/**
 * ADR-0003 / ADR-0017: the browser only ever renders REPLAYED/RECEIVED server events.
 * It never computes a score. Reducer is idempotent (eventId dedupe + roundId guards),
 * which is what makes Realtime Replay and duplicate/out-of-order delivery safe.
 */

export interface RelayViewPlayer {
  id: string;
  name: string;
  avatar: string;
  seat: number;
  ready: boolean;
  botLevel?: BotLevel;
}

export interface RelayLeaderRow {
  playerId: string;
  name: string;
  score: number;
  streak: number;
}

export interface RelayViewRound {
  id: string;
  index: number;
  total: number;
  lines: string[];
  options: string[];
  /** Whose turn it is. */
  playerId?: string;
  startedAt: number;
  answers: { playerId: string; optionIndex: number }[];
  correctIndex?: number;
  source?: string;
  deltas?: { playerId: string; points: number; correct: boolean }[];
}

export interface RelayLastReveal {
  roundId: string;
  correctIndex: number;
  source: string;
  deltas: { playerId: string; points: number; correct: boolean }[];
}

export interface RelayView {
  code: string;
  status: "waiting" | "playing" | "finished";
  hostId: string;
  players: RelayViewPlayer[];
  leaderboard: RelayLeaderRow[];
  round: RelayViewRound | null;
  lastReveal: RelayLastReveal | null;
  /** The most recent pick, for the small ✓/✗ beside the turn indicator. */
  lastAttempt: { playerId: string; correct: boolean } | null;
  seenEventIds: string[];
  lastRoundIndex: number;
}

export function emptyRelayView(code: string): RelayView {
  return {
    code,
    status: "waiting",
    hostId: "",
    players: [],
    leaderboard: [],
    round: null,
    lastReveal: null,
    lastAttempt: null,
    seenEventIds: [],
    lastRoundIndex: -1,
  };
}

/** Accepts unknown-shaped payloads safely; returns the same object when nothing changed. */
export function relayReducer(view: RelayView, payload: unknown): RelayView {
  const parsed = RelayEventSchema.safeParse(payload);
  if (!parsed.success) return view;
  return applyRelayEvent(view, parsed.data);
}

export function applyRelayEvent(view: RelayView, event: RelayEvent): RelayView {
  if (event.roomCode !== view.code) return view;
  if (view.seenEventIds.includes(event.eventId)) return view;

  const seen = [...view.seenEventIds, event.eventId];
  const base = { ...view, seenEventIds: seen };

  switch (event.type) {
    case "lobby:update":
      return { ...base, hostId: event.hostId, players: event.players };

    case "round:start": {
      if (event.index < base.lastRoundIndex) return base;
      return {
        ...base,
        status: "playing",
        lastRoundIndex: event.index,
        round: {
          id: event.roundId,
          index: event.index,
          total: event.total,
          lines: event.lines,
          options: event.options,
          playerId: event.playerId,
          startedAt: event.startedAt,
          answers: [],
        },
      };
    }

    case "answer:accepted": {
      if (!base.round || base.round.id !== event.roundId) return base;
      if (base.round.answers.some((a) => a.playerId === event.playerId)) return base;
      return {
        ...base,
        lastAttempt: { playerId: event.playerId, correct: event.correct },
        round: {
          ...base.round,
          answers: [...base.round.answers, { playerId: event.playerId, optionIndex: event.optionIndex }],
        },
      };
    }

    case "round:reveal": {
      if (!base.round || base.round.id !== event.roundId) return base;
      return {
        ...base,
        leaderboard: event.leaderboard,
        lastReveal: {
          roundId: event.roundId,
          correctIndex: event.correctIndex,
          source: event.source,
          deltas: event.deltas,
        },
        round: {
          ...base.round,
          correctIndex: event.correctIndex,
          source: event.source,
          deltas: event.deltas,
        },
      };
    }

    case "match:end":
      return { ...base, status: "finished", leaderboard: event.leaderboard };

    case "match:reset":
      return {
        ...base,
        status: "waiting",
        leaderboard: [],
        round: null,
        lastReveal: null,
        lastAttempt: null,
        lastRoundIndex: -1,
      };

    default:
      return base;
  }
}

/** Replay a whole event log in order (used on reconnect and in tests). */
export function replayRelayEvents(code: string, events: unknown[]): RelayView {
  return events.reduce<RelayView>((view, event) => relayReducer(view, event), emptyRelayView(code));
}
