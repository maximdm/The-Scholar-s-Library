// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { RoundFeedback } from "@/components/game/RoundFeedback";

const fetchMock = vi.fn().mockResolvedValue({ ok: true });

beforeEach(() => {
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("RoundFeedback", () => {
  it("posts one vote and confirms", async () => {
    render(
      <RoundFeedback
        scenarioId="king-of-elements"
        roundId="king-of-elements-r1"
        quoteId="all-things-are-water"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Too obscure" }));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/feedback");
    expect(JSON.parse(init.body)).toMatchObject({
      scenarioId: "king-of-elements",
      roundId: "king-of-elements-r1",
      verdict: "obscure",
    });
    expect(await screen.findByText(/Noted/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Fair round" })).toBeNull();
  });
});
