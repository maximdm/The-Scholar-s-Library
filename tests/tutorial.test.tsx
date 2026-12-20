// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { TutorialDialog } from "@/components/game/TutorialDialog";
import { TUTORIAL_KEY } from "@/lib/onboarding/storage";

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(cleanup);

describe("TutorialDialog", () => {
  it("walks through the steps", () => {
    render(<TutorialDialog onClose={() => {}} />);
    expect(screen.getByText("Read the line, name the voice")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Help now, trial later")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Back" })).toBeTruthy();
  });

  it("marks the tutorial seen and closes when skipped", () => {
    const onClose = vi.fn();
    render(<TutorialDialog onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem(TUTORIAL_KEY)).toBe("seen");
  });
});
