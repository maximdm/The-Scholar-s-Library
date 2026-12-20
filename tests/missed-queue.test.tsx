// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MissedQueue } from "@/components/home/MissedQueue";
import { emptyProgress, recordScenarioResult } from "@/lib/progress/types";
import { loadProgress, saveProgress } from "@/lib/progress/storage";
import type { MissedQuoteIndex } from "@/lib/progress/missed";

const index: MissedQuoteIndex = {
  byQuoteId: {
    "all-things-are-water": {
      quoteId: "all-things-are-water",
      text: "All things are water.",
      attribution: "Thales",
      personId: "thales",
      scenarioId: "king-of-elements",
      scenarioTitle: "The King of Elements",
    },
  },
  byRoundId: { "king-of-elements-r1": "all-things-are-water" },
};

beforeEach(() => {
  window.localStorage.clear();
  saveProgress(
    recordScenarioResult(emptyProgress({ kind: "guest", guestId: "g1" }), "king-of-elements", {
      stars: 1,
      score: 10,
      completedRounds: 1,
      missedQuotes: ["king-of-elements-r1"],
    }),
  );
});

afterEach(cleanup);

describe("MissedQueue", () => {
  it("resolves a legacy round id to its quote", async () => {
    render(<MissedQueue index={index} />);
    expect(await screen.findByText(/All things are water/)).toBeTruthy();
    expect(screen.getByText("Thales · The King of Elements")).toBeTruthy();
  });

  it("dismisses an entry from the local progress record", async () => {
    render(<MissedQueue index={index} />);
    fireEvent.click(await screen.findByRole("button", { name: "Dismiss Thales" }));
    expect(screen.queryByText(/All things are water/)).toBeNull();
    expect(loadProgress()?.missedQuotes).toEqual([]);
  });

  it("renders nothing without misses", () => {
    window.localStorage.clear();
    const { container } = render(<MissedQueue index={index} />);
    expect(container.firstChild).toBeNull();
  });
});
