// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { DailyChallenge } from "@/components/game/DailyChallenge";
import { ReviewSession } from "@/components/game/ReviewSession";
import { ArgueBack } from "@/components/game/ArgueBack";
import { StudioForm } from "@/components/studio/StudioForm";
import { getDailyChallenge } from "@/lib/content/daily-challenge";
import { loadProgress, saveProgress } from "@/lib/progress/storage";
import {
  applyReviewOutcomes,
  emptyProgress,
  type ReviewOutcome,
} from "@/lib/progress/types";

afterEach(() => {
  cleanup();
  window.speechSynthesis?.cancel?.();
});

beforeEach(() => {
  window.localStorage.clear();
});

// React 19 refuses to flush state updates from QuizRound's interval outside
// act(); the journey tests drive it purely through fireEvent, so silence the
// resulting warnings by simply not advancing timers.
// Journey tests drive QuizRound purely through fireEvent (no fake timers).

function clickOptionContaining(text: string) {
  const buttons = screen.getAllByRole("button");
  const target = buttons.find((button) => button.textContent?.includes(text));
  if (!target) throw new Error(`no option button containing: ${text}`);
  fireEvent.click(target);
}

describe("daily challenge journey", () => {
  it("completes five rounds, records the streak once, and offers a share link", async () => {
    const challenge = getDailyChallenge(new Date("2026-12-22T12:00:00Z"));
    render(<DailyChallenge scenario={challenge.scenario} rounds={challenge.rounds} dateKey={challenge.dateKey} />);

    fireEvent.click(screen.getByRole("button", { name: /Start today's challenge/ }));

    for (const round of challenge.rounds) {
      clickOptionContaining(round.options[round.correctIndex]);
      fireEvent.click(screen.getByRole("button", { name: "Lock answer" }));
      const next = screen.queryByRole("button", { name: "Next question" });
      if (next) fireEvent.click(next);
    }

    expect(await screen.findByText(/Challenge complete/)).toBeTruthy();
    const progress = loadProgress();
    expect(progress?.daily.completedOn).toBe("2026-12-22");
    expect(progress?.daily.streak).toBe(1);
    // Identify-speaker outcomes entered the review schedule.
    expect(Object.keys(progress?.review ?? {}).length).toBeGreaterThan(0);
  });
});

describe("review session journey", () => {
  it("shows due quotes and reschedules after answering", async () => {
    const outcomes: ReviewOutcome[] = [{ quoteId: "all-things-are-water", correct: false }];
    saveProgress(applyReviewOutcomes(emptyProgress({ kind: "guest", guestId: "g1" }), outcomes, "2026-12-20", "2026-12-20T10:00:00Z"));

    render(<ReviewSession />);
    expect(await screen.findByText(/All things are water/)).toBeTruthy();

    clickOptionContaining("Thales");
    fireEvent.click(screen.getByRole("button", { name: "Lock answer" }));
    fireEvent.click(screen.getByRole("button", { name: "Next question" }));
    expect(await screen.findByText(/Review complete/)).toBeTruthy();

    const progress = loadProgress();
    expect(progress?.review["all-things-are-water"]?.correctStreak).toBe(1);
    expect(progress?.review["all-things-are-water"]?.intervalDays).toBe(3);
  });

  it("shows an empty shelf when nothing is due", async () => {
    saveProgress(emptyProgress({ kind: "guest", guestId: "g1" }));
    render(<ReviewSession />);
    expect(await screen.findByText(/The shelf is clear/)).toBeTruthy();
  });
});

describe("argue back", () => {
  it("saves a stance-prefixed reflection to progress", async () => {
    saveProgress(emptyProgress({ kind: "guest", guestId: "g1" }));
    render(<ArgueBack quoteId="all-things-are-water" />);

    fireEvent.click(await screen.findByRole("button", { name: "Disagree" }));
    fireEvent.change(screen.getByLabelText("Your note on this line"), {
      target: { value: "Anaximander would have notes here." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));

    expect(loadProgress()?.reflections["all-things-are-water"]).toBe(
      "disagree: Anaximander would have notes here.",
    );
  });
});

describe("content studio", () => {
  it("rejects a flagged line without a caveat, then accepts a sourced one", async () => {
    render(
      <StudioForm
        people={[{ id: "thales", name: "Thales", era: "ancient-greece" }]}
        scenarios={[{ id: "king-of-elements", title: "The King of Elements" }]}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Quote text/), { target: { value: "All is water, maybe." } });
    fireEvent.change(screen.getByLabelText(/Source reference/), { target: { value: "test-source-1" } });
    fireEvent.change(screen.getByLabelText(/Caveat flag/), { target: { value: "reported" } });
    fireEvent.change(screen.getByLabelText(/Distractors/), {
      target: { value: "Anaximander, Anaximenes, Heraclitus" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Validate & preview/ }));
    expect(await screen.findByText(/caveat:/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Caveat \(required/), {
      target: { value: "Reported by Aristotle; no writing of Thales survives." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Validate & preview/ }));
    expect(await screen.findByText(/Valid\. Copy the snippet/)).toBeTruthy();
    expect(screen.getAllByText(/all-is-water-maybe/).length).toBeGreaterThan(0);
  });
});
