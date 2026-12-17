import { describe, expect, it } from "vitest";
import {
  CODE_LENGTH,
  MAX_PLAYERS,
  PassageSchema,
  RelayCommandSchema,
  RelayEventSchema,
  ROUND_COUNT,
  channelTopic,
} from "@/lib/realtime/contract";
import { relayPassages } from "@/content/passages/verse-relay";

describe("relay contract", () => {
  it("defines the agreed constants", () => {
    expect(MAX_PLAYERS).toBe(4);
    expect(ROUND_COUNT).toBe(8);
    expect(CODE_LENGTH).toBe(6);
    expect(channelTopic("k7m9q2")).toBe("room:K7M9Q2");
  });

  it("never accepts a score or timestamp in a command", () => {
    const parsed = RelayCommandSchema.parse({
      type: "answer", playerId: "p1", roundId: "r1", optionIndex: 2,
      score: 9999, receivedAt: 0,
    });
    expect(parsed).not.toHaveProperty("score");
    expect(parsed).not.toHaveProperty("receivedAt");
  });

  it("rejects invalid commands", () => {
    expect(RelayCommandSchema.safeParse({ type: "answer", playerId: "p1", roundId: "r1", optionIndex: 9 }).success).toBe(false);
    expect(RelayCommandSchema.safeParse({ type: "answer", playerId: "p1", roundId: "r1", optionIndex: 4 }).success).toBe(true);
    expect(RelayCommandSchema.safeParse({ type: "hack" }).success).toBe(false);
    expect(RelayCommandSchema.safeParse({ type: "join", playerId: "", name: "", avatar: "" }).success).toBe(false);
  });

  it("validates well-formed server events", () => {
    expect(RelayEventSchema.safeParse({
      type: "round:start", eventId: "e1", roomCode: "ABC123", serverAt: "2026-12-16T12:00:00Z",
      roundId: "r1", index: 1, total: 8, lines: ["a", "b"], options: ["a", "b", "c", "d", "e"],
      playerId: "p1", startedAt: 1000,
    }).success).toBe(true);
    expect(RelayEventSchema.safeParse({ type: "round:start", eventId: "e1" }).success).toBe(false);
  });
});

describe("passage packs", () => {
  it("supplies at least one cleared passage per round", () => {
    expect(relayPassages.length).toBeGreaterThanOrEqual(ROUND_COUNT);
    expect(new Set(relayPassages.map((p) => p.id)).size).toBe(relayPassages.length);
  });

  it("every passage satisfies the rights and evidence contract", () => {
    for (const passage of relayPassages) {
      expect(() => PassageSchema.parse(passage)).not.toThrow();
      expect(["public-domain", "cleared"]).toContain(passage.rightsStatus);
      expect(passage.lines.length).toBeGreaterThanOrEqual(3);
      expect(passage.sourceRef.length).toBeGreaterThan(0);
      expect(passage.reviewedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("rejects restricted passages", () => {
    expect(PassageSchema.safeParse({
      ...relayPassages[0], id: "restricted-work", rightsStatus: "restricted",
    }).success).toBe(false);
  });
});
