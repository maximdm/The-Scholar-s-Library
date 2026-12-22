import { MAX_PLAYERS, channelTopic } from "@/lib/realtime/contract";
import type { BotLevel, RelayCommand, RelayEvent, RelayPassage } from "@/lib/realtime/contract";
import { buildVerseOptions } from "@/lib/poetry/verses";
import { createRng, hashSeed } from "@/lib/prng";

/**
 * ADR-0003 / ADR-0017: the ONLY place score, correctness and receipt time are decided.
 * `ctx.now` is the server's clock. A RelayCommand never carries a score or timestamp.
 *
 * Turn-based mode: players take turns choosing the next verse from five cards.
 * A correct pick fits one verse and advances the passage; a miss passes the turn
 * while the line stays open; when everyone has missed, the line is revealed and
 * the passage advances. Most fitted verses wins.
 *
 * Bot scholars: a host may seat bots to fill empty seats. Their turns are
 * resolved by the server (seeded, deterministic per round) inside the request
 * that produced them, so no client ever answers on a bot's behalf.
 */

/** Bot accuracy by difficulty level (seeded, deterministic per round). */
export const BOT_ACCURACY_BY_LEVEL: Record<BotLevel, number> = {
  gentle: 0.4,
  scholar: 0.55,
  formidable: 0.78,
};

export const BOT_PERSONALITIES: Record<BotLevel, string> = {
  gentle: "A gentle guesser — mostly harmless.",
  scholar: "A steady scholar of verses.",
  formidable: "Formidable. Watch the cards.",
};

const BOT_IDENTITIES = [
  { name: "Automaton", avatar: "Bust" },
  { name: "Clockwork Owl", avatar: "Globe" },
  { name: "Poem-Golem", avatar: "Lamp" },
  { name: "The Understudy", avatar: "Quill" },
];

export function isBotPlayer(playerId: string): boolean {
  return playerId.startsWith("bot-");
}

export interface RelayPlayer {
  id: string;
  name: string;
  avatar: string;
  seat: number;
  ready: boolean;
  score: number;
  streak: number;
  /** Verses fitted in the right place. */
  fits: number;
  /** Bot difficulty for bot scholars; absent for humans. */
  botLevel?: BotLevel;
}

export interface RelayAnswer {
  playerId: string;
  optionIndex: number;
  receivedAt: number;
  order: number;
}

export interface RelayRound {
  id: string;
  /** Line index in the passage (also the progress marker). */
  index: number;
  total: number;
  passageId: string;
  source: string;
  /** Context lines before the target. */
  lines: string[];
  options: string[];
  correctIndex: number;
  /** Whose turn it is. */
  playerId: string;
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
  passage: RelayPassage | null;
  rounds: RelayRound[];
  currentRoundIndex: number;
  turnPlayerIndex: number;
  lineIndex: number;
  missedThisLine: string[];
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
    .sort((a, b) => b.fits - a.fits || a.seat - b.seat)
    .map((p) => ({ playerId: p.id, name: p.name, score: p.fits, streak: 0 }));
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
      ...(p.botLevel ? { botLevel: p.botLevel } : {}),
    })),
  };
}

function buildOptions(
  passage: RelayPassage,
  code: string,
  lineIndex: number,
  passages: RelayPassage[],
): string[] {
  return buildVerseOptions({
    poemId: passage.id,
    poemTitle: passage.title,
    sectionId: `${code}-${passage.id}`,
    lineIndex,
    correctLine: passage.lines[lineIndex],
    // Only already-shown lines may serve as same-passage distractors. Future
    // lines are upcoming answers; dealing them as decoys made multiplayer
    // far harder than solo practice, whose distractors come from the whole work.
    samePoemLines: passage.lines.slice(0, lineIndex),
    otherPoems: passages
      .filter((other) => other.id !== passage.id)
      .map((other) => ({ poemId: other.id, title: other.title, lines: other.lines })),
  }).map((option) => option.text);
}

function buildTurn(state: RoomState, ctx: EngineContext): RelayRound {
  const passage = state.passage!;
  const player = state.players[state.turnPlayerIndex];
  const options = buildOptions(passage, state.code, state.lineIndex, ctx.passages);
  return {
    id: `${state.code}-t${state.rounds.length + 1}`,
    index: state.lineIndex,
    total: passage.lines.length,
    passageId: passage.id,
    source: `${passage.author}, ${passage.title}`,
    lines: passage.lines.slice(0, state.lineIndex),
    options,
    correctIndex: options.indexOf(passage.lines[state.lineIndex]),
    playerId: player.id,
    startedAt: ctx.now,
    revealed: false,
    answers: [],
  };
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
    players: [{ ...input.host, seat: 1, ready: false, score: 0, streak: 0, fits: 0 }],
    passage: null,
    rounds: [],
    currentRoundIndex: 0,
    turnPlayerIndex: 0,
    lineIndex: 0,
    missedThisLine: [],
    seed: input.seed,
    createdAt: input.ctx.now,
    updatedAt: input.ctx.now,
    eventSeq: 1,
  };
  return { state, events: [lobbyEvent(state, input.ctx)] };
}

function withEvents(
  state: RoomState,
  ctx: EngineContext,
  events: RelayEvent[],
): { state: RoomState; events: RelayEvent[] } {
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
    total: round.total,
    lines: round.lines,
    options: round.options,
    playerId: round.playerId,
    startedAt: round.startedAt,
  };
}

function revealEvent(
  state: RoomState,
  round: RelayRound,
  ctx: EngineContext,
  deltas: { playerId: string; points: number; correct: boolean }[],
): RelayEvent {
  return {
    type: "round:reveal",
    eventId: "",
    roomCode: state.code,
    serverAt: ctx.serverAt,
    roundId: round.id,
    correctIndex: round.correctIndex,
    source: round.source,
    deltas,
    leaderboard: leaderboard(state),
  };
}

function replaceRound(state: RoomState, round: RelayRound): RoomState {
  return { ...state, rounds: state.rounds.map((entry) => (entry.id === round.id ? round : entry)) };
}

/** Next player in seat order who has not already missed this line. */
function nextTurnIndex(state: RoomState, missed: string[]): number {
  let index = (state.turnPlayerIndex + 1) % state.players.length;
  for (let step = 0; step < state.players.length; step += 1) {
    if (!missed.includes(state.players[index].id)) return index;
    index = (index + 1) % state.players.length;
  }
  return (state.turnPlayerIndex + 1) % state.players.length;
}

/** Closes the line and opens the next turn (or ends the match). */
function advanceLine(
  state: RoomState,
  ctx: EngineContext,
  round: RelayRound,
  events: RelayEvent[],
  deltas: { playerId: string; points: number; correct: boolean }[],
): CommandResult {
  const revealed = { ...round, revealed: true };
  const base = replaceRound(state, revealed);
  const reveal = revealEvent(base, revealed, ctx, deltas);
  const nextLine = base.lineIndex + 1;

  if (nextLine >= base.passage!.lines.length) {
    const finished: RoomState = { ...base, status: "finished", missedThisLine: [] };
    return {
      state: finished,
      events: [
        ...events,
        reveal,
        {
          type: "match:end",
          eventId: "",
          roomCode: base.code,
          serverAt: ctx.serverAt,
          leaderboard: leaderboard(finished),
        },
      ],
    };
  }

  const advanced: RoomState = {
    ...base,
    lineIndex: nextLine,
    missedThisLine: [],
    turnPlayerIndex: (base.turnPlayerIndex + 1) % base.players.length,
  };
  const turn = buildTurn(advanced, ctx);
  const next: RoomState = {
    ...advanced,
    rounds: [...advanced.rounds, turn],
    currentRoundIndex: advanced.rounds.length,
  };
  return { state: next, events: [...events, reveal, roundStartEvent(next, turn, ctx)] };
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
        players: [
          ...state.players,
          {
            id: command.playerId,
            name: command.name,
            avatar: command.avatar,
            seat,
            ready: false,
            score: 0,
            streak: 0,
            fits: 0,
          },
        ],
      };
      return withEvents(next, ctx, [lobbyEvent(next, ctx)]);
    }

    case "addBot": {
      if (!player) return fail("Unknown player");
      if (player.id !== state.hostId) return fail("Only the host can seat a bot");
      if (state.status !== "waiting") return fail("Room is not accepting players");
      if (state.players.length >= MAX_PLAYERS) return fail(`Room is full (${MAX_PLAYERS} players)`);
      const seat = Math.max(...state.players.map((p) => p.seat), 0) + 1;
      const identity = BOT_IDENTITIES[(seat - 1) % BOT_IDENTITIES.length];
      const next: RoomState = {
        ...state,
        players: [
          ...state.players,
          {
            id: `bot-${seat}`,
            name: identity.name,
            avatar: identity.avatar,
            seat,
            ready: true,
            score: 0,
            streak: 0,
            fits: 0,
            botLevel: command.difficulty ?? "scholar",
          },
        ],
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

      // Prefer passages long enough for a real match.
      const pool = ctx.passages.filter((passage) => passage.lines.length >= 8);
      const source = pool.length > 0 ? pool : ctx.passages;
      const passage = source[state.seed % source.length];
      const base: RoomState = {
        ...state,
        status: "playing",
        passage,
        players: state.players.map((p) => ({ ...p, score: 0, streak: 0, fits: 0 })),
        rounds: [],
        currentRoundIndex: 0,
        turnPlayerIndex: 0,
        lineIndex: 1,
        missedThisLine: [],
      };
      const turn = buildTurn(base, ctx);
      const next: RoomState = { ...base, rounds: [turn] };
      return withEvents(next, ctx, [roundStartEvent(next, turn, ctx)]);
    }

    case "answer": {
      if (!player) return fail("Unknown player");
      if (state.status !== "playing") return fail("No active turn");
      const round = state.rounds[state.currentRoundIndex];
      if (!round || round.revealed || round.id !== command.roundId) return fail("Turn is not active");
      const current = state.players[state.turnPlayerIndex];
      if (!current || current.id !== player.id) return fail("Not your turn");
      if (round.answers.some((a) => a.playerId === player.id)) return { state, events: [] };

      const answer: RelayAnswer = {
        playerId: player.id,
        optionIndex: command.optionIndex,
        receivedAt: ctx.now,
        order: round.answers.length,
      };
      const correct = command.optionIndex === round.correctIndex;
      const players = state.players.map((p) =>
        p.id === player.id && correct ? { ...p, score: p.score + 1, fits: p.fits + 1 } : p,
      );
      const answered: RelayRound = { ...round, answers: [...round.answers, answer] };
      const base = replaceRound({ ...state, players }, answered);
      const accepted: RelayEvent = {
        type: "answer:accepted",
        eventId: "",
        roomCode: state.code,
        serverAt: ctx.serverAt,
        roundId: round.id,
        playerId: player.id,
        optionIndex: answer.optionIndex,
        correct,
        receivedAt: answer.receivedAt,
        order: answer.order,
      };
      const deltas = [{ playerId: player.id, points: correct ? 1 : 0, correct }];

      if (correct) return advanceLine(base, ctx, answered, [accepted], deltas);

      const missed = [...state.missedThisLine, player.id];
      if (missed.length >= state.players.length) {
        return advanceLine({ ...base, missedThisLine: missed }, ctx, answered, [accepted], deltas);
      }

      const passed: RoomState = {
        ...base,
        missedThisLine: missed,
        turnPlayerIndex: nextTurnIndex(state, missed),
      };
      const turn = buildTurn(passed, ctx);
      const next: RoomState = {
        ...passed,
        rounds: [...passed.rounds, turn],
        currentRoundIndex: passed.rounds.length,
      };
      return withEvents(next, ctx, [accepted, roundStartEvent(next, turn, ctx)]);
    }

    case "reveal": {
      if (!player) return fail("Unknown player");
      if (player.id !== state.hostId) return fail("Only the host can reveal");
      const round = state.rounds[state.currentRoundIndex];
      if (!round || round.revealed || round.id !== command.roundId) return fail("Turn is not active");
      return advanceLine(state, ctx, round, [], []);
    }

    case "rematch": {
      if (!player) return fail("Unknown player");
      if (player.id !== state.hostId) return fail("Only the host can rematch");
      if (state.status !== "finished") return fail("Match is not finished");
      const next: RoomState = {
        ...state,
        status: "waiting",
        players: state.players.map((p) => ({ ...p, ready: false, score: 0, streak: 0, fits: 0 })),
        passage: null,
        rounds: [],
        currentRoundIndex: 0,
        turnPlayerIndex: 0,
        lineIndex: 0,
        missedThisLine: [],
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

/**
 * Drains every consecutive bot turn in the current request, so a bot's move
 * never dangles waiting for a client command that will never come. Deterministic
 * per (room seed, round, bot) and safe to call after ANY command; a no-op when
 * the active turn belongs to a human.
 */
export function resolveBotTurns(state: RoomState, ctx: EngineContext): CommandResult {
  let current = state;
  const events: RelayEvent[] = [];
  // Each iteration resolves at least one answer; the cap is pure paranoia.
  for (let step = 0; step < 256; step += 1) {
    if (current.status !== "playing") break;
    const round = current.rounds[current.currentRoundIndex];
    const turnPlayer = current.players[current.turnPlayerIndex];
    if (!round || round.revealed || !turnPlayer || !isBotPlayer(turnPlayer.id)) break;

    const rng = createRng(hashSeed(`${current.seed}:${round.id}:${turnPlayer.id}`));
    const correct = rng() < BOT_ACCURACY_BY_LEVEL[turnPlayer.botLevel ?? "scholar"];
    const optionIndex = correct
      ? round.correctIndex
      : [0, 1, 2, 3, 4].filter((i) => i !== round.correctIndex)[
          Math.floor(rng() * 4) % 4
        ];
    const result = applyCommand(
      current,
      { type: "answer", playerId: turnPlayer.id, roundId: round.id, optionIndex },
      ctx,
    );
    if (result.error) break;
    current = result.state;
    events.push(...result.events);
  }
  return { state: current, events };
}
