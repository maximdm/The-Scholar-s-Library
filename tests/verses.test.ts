import { describe, expect, it } from "vitest";
import {
  accuracyPercent,
  autoAdvanceDelay,
  buildVerseOptions,
  classifyOption,
  currentStreak,
  mashupText,
  mashupTitle,
  trailWindow,
} from "@/lib/poetry/verses";
import type { MashupEntry } from "@/lib/poetry/verses";

const input = {
  poemId: "odyssey",
  poemTitle: "The Odyssey",
  sectionId: "odyssey-book-1",
  lineIndex: 5,
  correctLine: "The man for wisdom's various arts renown'd,",
  samePoemLines: [
    "Long exercised in woes, O Muse! resound;",
    "Who, when his arms had wrought the destined fall",
    "Of sacred Troy, and razed her heaven-built wall,",
    "The man for wisdom's various arts renown'd,",
  ],
  otherPoems: [
    {
      poemId: "inferno",
      title: "Inferno",
      lines: ["Midway upon the journey of our life", "I found myself within a forest dark,"],
    },
    {
      poemId: "othello",
      title: "Othello",
      lines: ["Tush, never tell me, I take it much unkindly", "Though in the trade of war I have slain men,"],
    },
  ],
};

describe("verse cards", () => {
  const options = buildVerseOptions(input);

  it("always has five unique cards including the answer", () => {
    expect(options).toHaveLength(5);
    expect(new Set(options.map((option) => option.text)).size).toBe(5);
    expect(options.filter((option) => option.correct)).toHaveLength(1);
    expect(options.find((option) => option.correct)!.text).toBe(input.correctLine);
  });

  it("mixes same-poem and other-poem wrong cards", () => {
    const wrong = options.filter((option) => !option.correct);
    expect(wrong.some((option) => option.poemId === "odyssey")).toBe(true);
    expect(wrong.some((option) => option.poemId !== "odyssey")).toBe(true);
  });

  it("is deterministic", () => {
    expect(buildVerseOptions(input)).toEqual(options);
  });

  it("classifies choices for the green/blue/red feedback", () => {
    const correct = options.find((option) => option.correct)!;
    const same = options.find((option) => !option.correct && option.poemId === "odyssey")!;
    const other = options.find((option) => option.poemId !== "odyssey")!;
    expect(classifyOption(correct, "odyssey")).toBe("right-place");
    expect(classifyOption(same, "odyssey")).toBe("right-poem");
    expect(classifyOption(other, "odyssey")).toBe("wrong-poem");
  });

  it("never repeats the correct line as a distractor", () => {
    expect(options.filter((option) => option.text === input.correctLine)).toHaveLength(1);
  });
});

describe("accuracy and mashup", () => {
  it("rounds accuracy", () => {
    expect(accuracyPercent(1, 3)).toBe(33);
    expect(accuracyPercent(0, 0)).toBe(0);
  });

  it("gives the mashup a comedic title", () => {
    expect(mashupTitle("The Odyssey", 95)).toContain("Almost the Real Thing");
    expect(mashupTitle("The Odyssey", 10)).toContain("A Glorious Mess");
  });

  it("writes the player's poem with the right verse in parentheses", () => {
    const text = mashupText({
      title: "T",
      accuracy: 50,
      entries: [
        {
          text: "A line",
          correctText: "The real line",
          poemId: "inferno",
          poemTitle: "Inferno",
          choice: "wrong-poem",
        },
        {
          text: "Right line",
          correctText: "Right line",
          poemId: "odyssey",
          poemTitle: "The Odyssey",
          choice: "right-place",
        },
      ],
    });
    expect(text).toContain("A line (The real line)");
    expect(text).toContain("Right line");
    expect(text).not.toContain("Right line (Right line)");
    expect(text).toContain("50%");
  });
});

describe("verse trail", () => {
  const entry = (choice: "right-place" | "right-poem" | "wrong-poem"): MashupEntry => ({
    text: "A line",
    correctText: "The real line",
    poemId: "inferno",
    poemTitle: "Inferno",
    choice,
  });

  it("counts the current run of right-place entries", () => {
    expect(currentStreak([entry("wrong-poem"), entry("right-place"), entry("right-place")])).toBe(2);
    expect(currentStreak([entry("right-place"), entry("wrong-poem")])).toBe(0);
    expect(currentStreak([])).toBe(0);
  });

  it("scales the auto-advance delay with the line and caps it", () => {
    expect(autoAdvanceDelay("")).toBe(1100);
    expect(autoAdvanceDelay("abcd")).toBe(1172);
    expect(autoAdvanceDelay("x".repeat(500))).toBe(3400);
  });

  it("windows the trail to the newest entries unless expanded", () => {
    const items = [1, 2, 3, 4, 5, 6];
    expect(trailWindow(items, 3, false)).toEqual({ visible: [4, 5, 6], hidden: 3 });
    expect(trailWindow(items, 3, true)).toEqual({ visible: items, hidden: 0 });
    expect(trailWindow([1], 3, false)).toEqual({ visible: [1], hidden: 0 });
  });
});
