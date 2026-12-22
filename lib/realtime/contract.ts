import { z } from "zod";

/**
 * ADR-0003 / ADR-0017: ONE typed contract shared by the server Route Handlers and the
 * browser reducer. Clients send RelayCommand; the server alone emits RelayEvent.
 * A command never contains a score, timestamp or correctness flag.
 */

export const MAX_PLAYERS = 4;
export const CODE_LENGTH = 6;

export const BotLevelSchema = z.enum(["gentle", "scholar", "formidable"]);
export type BotLevel = z.infer<typeof BotLevelSchema>;

const CodeSchema = z.string().regex(/^[A-Z0-9]{6}$/);
const SlugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export function channelTopic(code: string): string {
  return `room:${code.toUpperCase()}`;
}

/* ---------------------------------------------------------------- commands */

export const RelayCommandSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("join"),
    playerId: z.string().min(1),
    name: z.string().min(1).max(24),
    avatar: z.string().min(1).max(24),
    /** Supabase anonymous auth user id, used only to authorise the private Realtime channel. */
    authUserId: z.string().uuid().optional(),
  }),
  z.object({ type: z.literal("ready"), playerId: z.string().min(1), ready: z.boolean() }),
  z.object({ type: z.literal("start"), playerId: z.string().min(1) }),
  /** Host-only: seat a server-resolved bot scholar (no client ever answers for it). */
  z.object({ type: z.literal("addBot"), playerId: z.string().min(1), difficulty: BotLevelSchema.optional() }),
  z.object({ type: z.literal("answer"), playerId: z.string().min(1), roundId: z.string().min(1), optionIndex: z.number().int().min(0).max(4) }),
  z.object({ type: z.literal("reveal"), playerId: z.string().min(1), roundId: z.string().min(1) }),
  z.object({ type: z.literal("rematch"), playerId: z.string().min(1) }),
]);

export type RelayCommand = z.infer<typeof RelayCommandSchema>;

/* ------------------------------------------------------------------ events */

const BaseEvent = {
  eventId: z.string().min(1),
  roomCode: CodeSchema,
  serverAt: z.string().min(1),
};

export const RelayEventSchema = z.discriminatedUnion("type", [
  z.object({
    ...BaseEvent,
    type: z.literal("lobby:update"),
    players: z.array(z.object({
      id: z.string(), name: z.string(), avatar: z.string(), seat: z.number().int(), ready: z.boolean(),
      botLevel: BotLevelSchema.optional(),
    })),
    hostId: z.string(),
  }),
  z.object({
    ...BaseEvent,
    type: z.literal("round:start"),
    roundId: z.string().min(1),
    index: z.number().int().nonnegative(),
    total: z.number().int().positive(),
    lines: z.array(z.string()).min(1),
    options: z.array(z.string()).length(5),
    /** Whose turn it is. */
    playerId: z.string().min(1),
    startedAt: z.number().int(),
  }),
  z.object({
    ...BaseEvent,
    type: z.literal("answer:accepted"),
    roundId: z.string().min(1),
    playerId: z.string(),
    optionIndex: z.number().int(),
    correct: z.boolean(),
    receivedAt: z.number().int(),
    order: z.number().int().nonnegative(),
  }),
  z.object({
    ...BaseEvent,
    type: z.literal("round:reveal"),
    roundId: z.string().min(1),
    correctIndex: z.number().int().min(0).max(4),
    source: z.string(),
    deltas: z.array(z.object({ playerId: z.string(), points: z.number().int(), correct: z.boolean() })),
    leaderboard: z.array(z.object({ playerId: z.string(), name: z.string(), score: z.number().int(), streak: z.number().int() })),
  }),
  z.object({
    ...BaseEvent,
    type: z.literal("match:end"),
    leaderboard: z.array(z.object({ playerId: z.string(), name: z.string(), score: z.number().int(), streak: z.number().int() })),
  }),
  z.object({ ...BaseEvent, type: z.literal("match:reset") }),
]);

export type RelayEvent = z.infer<typeof RelayEventSchema>;
export type RelayEventType = RelayEvent["type"];

export const RELAY_EVENT_TYPES: RelayEventType[] = [
  "lobby:update", "round:start", "answer:accepted", "round:reveal", "match:end", "match:reset",
];

/* ---------------------------------------------------------------- passages */

export const PassageSchema = z.object({
  id: SlugSchema,
  workId: SlugSchema,
  title: z.string().min(1),
  author: z.string().min(1),
  lines: z.array(z.string().min(1)).min(3),
  translation: z.string().optional(),
  translationYear: z.number().int().optional(),
  rightsStatus: z.enum(["public-domain", "cleared"]),
  sourceRef: z.string().min(1),
  reviewedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  jurisdictionNotes: z.string().optional(),
});

export type RelayPassage = z.infer<typeof PassageSchema>;
