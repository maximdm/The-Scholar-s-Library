import {
  MAX_PLAYERS,
  ROUND_COUNT,
  ROUND_TIME_MS,
  channelTopic,
} from "@/lib/realtime/contract";
import type { RelayCommand, RelayEvent, RelayPassage } from "@/lib/realtime/contract";

/**
 * ADR-0003 / ADR-0017: the ONLY place score, correctness and receipt time are decided.
 * `ctx.now` is the server's clock. A RelayCommand never carries a score or timestamp.
 */

export interface RelayPlayer {
  id: string;
  name: string;
  avatar: string;
  seat: number;
  ready: boolean;
  score: number;
  streak: number;
}

export interface RelayAnswer {
  playerId: string;
  optionIndex: number;
  receivedAt: number;
  order: number;
}

export interface RelayRound {
  id: string;
  index: number;
  passageId: string;
  lines: string[];
  options: string[];
  correctIndex: number;
  source: string;
  startedAt: number;
  revealed: boolean;
  answers: RelayAnswer[];
}

export interface RoomState {
  code: string;
  topic: string;
  status: "waiting" | "playing" | "finished";
  hostId: string;
  players: RelayPlayer[];
  rounds: RelayRound[];
  currentRoundIndex: number;
  seed: number;
  createdAt: number;
  updatedAt: number;
  eventSeq: number;
}

export interface EngineContext {
  now: number;
  serverAt: string;
  passages: RelayPassage[];
}

export interface CommandResult {
  state: RoomState;
  events: RelayEvent[];
  error?: string;
}

function leaderboard(state: RoomState) {
  return [...state.players]
    .sort((a, b) => b.score - a.score || a.seat - b.seat)
    .map((p) => ({ playerId: p.id, name: p.name, score: p.score, streak: p.streak }));
}

function lobbyEvent(state: RoomState, ctx: EngineContext): RelayEvent {
  return {
    type: "lobby:update",
    eventId: `${state.code}-${state.eventSeq}`,
    roomCode: state.code,
    serverAt: ctx.serverAt,
    hostId: state.hostId,
    players: state.players.map((p) => ({
      id: p.id, name: p.name, avatar: p.avatar, seat: p.seat, ready: p.ready,
    })),
  };
}

/** Deterministic option construction: correct line plus three lines from other passages. */
export function buildRounds(passages: RelayPassage[], seed: number, code: string, startedAt: number): RelayRound[] {
  const chosen = passages.slice(0, ROUND_COUNT);
  return chosen.map((passage, index) => {
    const correct = passage.lines[2];
    const distractors: string[] = [];
    for (let offset = 1; distractors.length < 3 && offset < chosen.length; offset++) {
      const candidate = chosen[(index + offset + seed) % chosen.length].lines[2];
      if (candidate !== correct && !distractors.includes(candidate)) distractors.push(candidate);
    }
    const base = [correct, ...distractors.slice(0, 3)];
    const shift = index % base.length;
    const options = [...base.slice(shift), ...base.slice(0, shift)];
    return {
      id: `${code}-r${index + 1}`,
      index,
      passageId: passage.id,
      lines: passage.lines.slice(0, 2),
      options,
      correctIndex: options.indexOf(correct),
      source: `${passage.author}, ${passage.title}`,
      startedAt,
      revealed: false,
      answers: [],
    };
  });
}

export function createRoom(input: {
  code: string;
  host: { id: string; name: string; avatar: string };
  seed: number;
  ctx: EngineContext;
}): { state: RoomState; events: RelayEvent[] } {
  const state: RoomState = {
    code: input.code,
    topic: channelTopic(input.code),
    status: "waiting",
    hostId: input.host.id,
    players: [{ ...input.host, seat: 1, ready: false, score: 0, streak: 0 }],
    rounds: [],
    currentRoundIndex: 0,
    seed: input.seed,
    createdAt: input.ctx.now,
    updatedAt: input.ctx.now,
    eventSeq: 1,
  };
  return { state, events: [lobbyEvent(state, input.ctx)] };
}

function withEvents(state: RoomState, ctx: EngineContext, events: RelayEvent[]): { state: RoomState; events: RelayEvent[] } {
  const seq = state.eventSeq;
  const stamped = events.map((e, i) => ({ ...e, eventId: `${state.code}-${seq + i}` }) as RelayEvent);
  return {
    state: { ...state, eventSeq: seq + stamped.length, updatedAt: ctx.now },
    events: stamped,
  };
}

function roundStartEvent(state: RoomState, round: RelayRound, ctx: EngineContext): RelayEvent {
  return {
    type: "round:start",
    eventId: "",
    roomCode: state.code,
    serverAt: ctx.serverAt,
    roundId: round.id,
    index: round.index,
    total: state.rounds.length,
    lines: round.lines,
    options: round.options,
    startedAt: round.startedAt,
  };
}

function streakMultiplier(streak: number): number {
  return 1 + Math.min(Math.max(streak, 0), 5) * 0.1;
}

/** Server-side reveal: computes every delta from `receivedAt` (never from client data). */
function revealRound(state: RoomState, ctx: EngineContext): { state: RoomState; events: RelayEvent[] } {
  const index = state.currentRoundIndex;
  const round = state.rounds[index];
  if (!round || round.revealed) return { state, events: [] };

  const correctAnswers = round.answers
    .filter((a) => a.optionIndex === round.correctIndex)
    .sort((a, b) => a.receivedAt - b.receivedAt || a.order - b.order);
  const orderBonus = [40, 25, 10, 0];

  const players = state.players.map((p) => ({ ...p }));
  const deltas = round.answers.map((answer) => {
    const player = players.find((p) => p.id === answer.playerId)!;
    const correct = answer.optionIndex === round.correctIndex;
    const remaining = Math.max(0, ROUND_TIME_MS - (answer.receivedAt - round.startedAt));
    const speed = Math.round(100 * (remaining / ROUND_TIME_MS));
    const place = correctAnswers.findIndex((a) => a.playerId === answer.playerId);
    const bonus = place >= 0 ? (orderBonus[Math.min(place, 3)] ?? 0) : 0;
    const raw = correct ? Math.round((100 + speed + bonus) * streakMultiplier(player.streak)) : -30;
    player.score = Math.max(0, player.score + raw);
    player.streak = correct ? player.streak + 1 : 0;
    return { playerId: answer.playerId, points: raw, correct };
  });

  const revealedRound: RelayRound = { ...round, revealed: true };
  const rounds = state.rounds.map((r, i) => (i === index ? revealedRound : r));
  const next: RoomState = { ...state, players, rounds };
  const board = leaderboard(next);

  const reveal: RelayEvent = {
    type: "round:reveal",
    eventId: "",
    roomCode: state.code,
    serverAt: ctx.serverAt,
    roundId: round.id,
    correctIndex: round.correctIndex,
    source: round.source,
    deltas,
    leaderboard: board,
  };

  if (index + 1 >= rounds.length) {
    const finished: RoomState = { ...next, status: "finished" };
    return withEvents(finished, ctx, [
      reveal,
      { type: "match:end", eventId: "", roomCode: state.code, serverAt: ctx.serverAt, leaderboard: board },
    ]);
  }

  const following = { ...rounds[index + 1], startedAt: ctx.now };
  const advanced: RoomState = {
    ...next,
    currentRoundIndex: index + 1,
    rounds: rounds.map((r, i) => (i === index + 1 ? following : r)),
  };
  return withEvents(advanced, ctx, [reveal, roundStartEvent(advanced, following, ctx)]);
}

export function applyCommand(state: RoomState, command: RelayCommand, ctx: EngineContext): CommandResult {
  const fail = (error: string): CommandResult => ({ state, events: [], error });
  const player = state.players.find((p) => p.id === command.playerId);

  switch (command.type) {
    case "join": {
      if (state.status !== "waiting") return fail("Room is not accepting players");
      if (player) return { state, events: [] };
      if (state.players.length >= MAX_PLAYERS) return fail(`Room is full (${MAX_PLAYERS} players)`);
      const seat = Math.max(...state.players.map((p) => p.seat), 0) + 1;
      const next: RoomState = {
        ...state,
        players: [...state.players, { id: command.playerId, name: command.name, avatar: command.avatar, seat, ready: false, score: 0, streak: 0 }],
      };
      return withEvents(next, ctx, [lobbyEvent(next, ctx)]);
    }

    case "ready": {
      if (!player) return fail("Unknown player");
      if (state.status !== "waiting") return fail("Game already started");
      const next: RoomState = {
        ...state,
        players: state.players.map((p) => (p.id === player.id ? { ...p, ready: command.ready } : p)),
      };
      return withEvents(next, ctx, [lobbyEvent(next, ctx)]);
    }

    case "start": {
      if (!player) return fail("Unknown player");
      if (player.id !== state.hostId) return fail("Only the host can start");
      if (state.status !== "waiting") return fail("Game already started");
      if (state.players.length < 2) return fail("At least two players are needed");
      if (!state.players.every((p) => p.ready)) return fail("Everyone must be ready");
      const rounds = buildRounds(ctx.passages, state.seed, state.code, ctx.now);
      const next: RoomState = { ...state, status: "playing", rounds, currentRoundIndex: 0 };
      return withEvents(next, ctx, [roundStartEvent(next, rounds[0], ctx)]);
    }

    case "answer": {
      if (!player) return fail("Unknown player");
      if (state.status !== "playing") return fail("No active round");
      const round = state.rounds[state.currentRoundIndex];
      if (!round || round.revealed || round.id !== command.roundId) return fail("Round is not active");
      if (round.answers.some((a) => a.playerId === player.id)) return { state, events: [] };
      const answer: RelayAnswer = {
        playerId: player.id,
        optionIndex: command.optionIndex,
        receivedAt: ctx.now,
        order: round.answers.length,
      };
      const updated: RelayRound = { ...round, answers: [...round.answers, answer] };
      const next: RoomState = {
        ...state,
        rounds: state.rounds.map((r, i) => (i === state.currentRoundIndex ? updated : r)),
      };
      const accepted: RelayEvent = {
        type: "answer:accepted",
        eventId: "",
        roomCode: state.code,
        serverAt: ctx.serverAt,
        roundId: round.id,
        playerId: player.id,
        optionIndex: answer.optionIndex,
        receivedAt: answer.receivedAt,
        order: answer.order,
      };
      const base = withEvents(next, ctx, [accepted]);
      if (updated.answers.length >= state.players.length) {
        const revealed = revealRound(base.state, ctx);
        return { state: revealed.state, events: [...base.events, ...revealed.events] };
      }
      return base;
    }

    case "reveal": {
      if (!player) return fail("Unknown player");
      if (player.id !== state.hostId) return fail("Only the host can reveal");
      const round = state.rounds[state.currentRoundIndex];
      if (!round || round.revealed || round.id !== command.roundId) return fail("Round is not active");
      return revealRound(state, ctx);
    }

    case "rematch": {
      if (!player) return fail("Unknown player");
      if (player.id !== state.hostId) return fail("Only the host can rematch");
      if (state.status !== "finished") return fail("Match is not finished");
      const next: RoomState = {
        ...state,
        status: "waiting",
        players: state.players.map((p) => ({ ...p, ready: false, score: 0, streak: 0 })),
        rounds: [],
        currentRoundIndex: 0,
        seed: state.seed + 1,
      };
      return withEvents(next, ctx, [
        { type: "match:reset", eventId: "", roomCode: state.code, serverAt: ctx.serverAt },
        lobbyEvent(next, ctx),
      ]);
    }

    default:
      return fail("Unknown command");
  }
}
