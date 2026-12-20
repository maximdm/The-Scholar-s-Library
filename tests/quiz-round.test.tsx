// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { QuizRound } from "@/components/game/QuizRound";
import { getScenario } from "@/lib/campaign/registry";
import type { RoundView } from "@/lib/game/types";

afterEach(cleanup);

const scenario = getScenario("king-of-elements")!;

const baseRound: RoundView = {
  roundId: "t-r1",
  index: 0,
  total: 1,
  quoteId: "test",
  text: "A quote",
  options: ["One", "Two", "Three", "Four"],
  correctIndex: 0,
};

describe("QuizRound round types", () => {
  it("renders a spot-the-fake round with its own prompt and unquoted lines", () => {
    const fakeRound: RoundView = {
      ...baseRound,
      text: "Three of these lines are genuine. One is a forgery.",
      prompt: "Which line is the impostor?",
      kind: "spot-the-fake",
      options: ["Genuine one", "Genuine two", "Genuine three", "The invented line"],
      correctIndex: 3,
      caveat: "No ancient source attributes this line.",
      sourceRef: "editorial note",
    };
    render(<QuizRound scenario={scenario} rounds={[fakeRound]} onFinished={() => {}} />);
    expect(screen.getByText("Which line is the impostor?")).toBeTruthy();
    expect(screen.getByText("The invented line")).toBeTruthy();
    expect(screen.queryByText(/“Three of these lines/)).toBeNull();
  });

  it("labels every answer option, including a fifth", () => {
    const fiveOptions: RoundView = {
      ...baseRound,
      options: ["One", "Two", "Three", "Four", "Five"],
    };
    render(<QuizRound scenario={scenario} rounds={[fiveOptions]} onFinished={() => {}} />);
    for (const letter of ["A", "B", "C", "D", "E"]) {
      expect(screen.getByText(letter)).toBeTruthy();
    }
  });

  it("renders a clue ladder region", () => {
    const ladderRound: RoundView = {
      ...baseRound,
      clues: ["School: Stoicism", "Era: Rome", "The name begins with “S”"],
    };
    render(<QuizRound scenario={scenario} rounds={[ladderRound]} onFinished={() => {}} />);
    expect(screen.getByLabelText("Clues")).toBeTruthy();
  });
});
