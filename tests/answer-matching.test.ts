import { describe, expect, it } from "vitest";
import { matchesAccepted, normalizeAnswer } from "@/lib/game/answer-matching";

describe("normalizeAnswer", () => {
  it("strips diacritics, case and punctuation", () => {
    expect(normalizeAnswer("Anaximenēs")).toBe("anaximenes");
    expect(normalizeAnswer("  Kaṇāda  ")).toBe("kanada");
    expect(normalizeAnswer("Pythagoras of Samos!")).toBe("pythagoras of samos");
  });
});

describe("matchesAccepted", () => {
  it("matches the label and its aliases", () => {
    expect(matchesAccepted("HERAKLEITOS", "Heraclitus", ["Herakleitos"])).toBe(true);
    expect(matchesAccepted("Konada", "Kanada", ["Konada", "Kaṇāda"])).toBe(true);
  });

  it("rejects near misses", () => {
    expect(matchesAccepted("Hercules", "Heraclitus", ["Herakleitos"])).toBe(false);
    expect(matchesAccepted("", "Thales")).toBe(false);
  });
});
