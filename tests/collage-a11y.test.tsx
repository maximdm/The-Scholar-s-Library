// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { CollageDesk } from "@/components/collage/CollageDesk";
import { deriveCollageDeck } from "@/lib/collage/deck";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const deck = deriveCollageDeck();

describe("Collage Desk accessibility", () => {
  it("supports draw, click-to-place, keyboard move and keyboard add-to-line", () => {
    const { container } = render(<CollageDesk deck={deck} />);
    fireEvent.click(screen.getByRole("button", { name: "Draw five" }));

    const handSection = Array.from(container.querySelectorAll("section")).find((s) =>
      s.textContent?.includes("Your hand"),
    )!;
    const firstCard = Array.from(handSection.querySelectorAll("button")).find((b) =>
      deck.some((c) => b.textContent?.startsWith(c.text)),
    );
    expect(firstCard).toBeDefined();
    const text = deck.find((c) => firstCard!.textContent?.startsWith(c.text))!.text;
    fireEvent.click(firstCard!);

    const canvas = container.querySelector<HTMLElement>('[aria-label^="Collage canvas"]')!;
    expect(canvas).toBeTruthy();
    expect(canvas.textContent).toContain(text);

    const placed = canvas.querySelector<HTMLElement>('[style*="left"]')!;
    const before = placed.style.left;
    fireEvent.keyDown(canvas, { key: "ArrowRight" });
    expect(canvas.querySelector<HTMLElement>('[style*="left"]')!.style.left).not.toBe(before);

    fireEvent.keyDown(canvas, { key: "Enter" });
    const line = screen.getByLabelText("Assembled line in reading order");
    expect(line.textContent).toContain(text);
  });

  it("exposes dialogs with accessible names and closes on Escape", () => {
    render(<CollageDesk deck={deck} />);
    fireEvent.click(screen.getByRole("button", { name: "Export" }));
    expect(screen.getByRole("dialog", { name: "Export your collage" })).toBeTruthy();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Export your collage" })).toBeNull();
  });

  it("exposes a reduced-motion-safe, unscored desk", () => {
    render(<CollageDesk deck={deck} />);
    expect(screen.getByText("No timer. No score.")).toBeTruthy();
    expect(screen.getByLabelText("Title")).toBeTruthy();
  });

  it("disables drawing once the hand is full", () => {
    render(<CollageDesk deck={deck} />);
    fireEvent.click(screen.getByRole("button", { name: "Draw five" }));
    fireEvent.click(screen.getByRole("button", { name: "Draw five" }));
    expect(screen.getByRole("button", { name: "Draw a card" })).toHaveProperty("disabled", true);
    expect(screen.getByRole("button", { name: "Draw five" })).toHaveProperty("disabled", true);
  });

  it("moves focus into a dialog and restores it on close", () => {
    render(<CollageDesk deck={deck} />);
    const exportButton = screen.getByRole("button", { name: "Export" });
    exportButton.focus();
    fireEvent.click(exportButton);
    const dialog = screen.getByRole("dialog", { name: "Export your collage" });
    expect(dialog.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Export your collage" })).toBeNull();
    expect(document.activeElement).toBe(exportButton);
  });

  it("reports a full browser storage instead of crashing on save", () => {
    render(<CollageDesk deck={deck} />);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByText(/storage is full/i)).toBeTruthy();
  });

  it("flips a placed card to its context and back", () => {
    const { container } = render(<CollageDesk deck={deck} />);
    fireEvent.click(screen.getByRole("button", { name: "Draw five" }));
    const handSection = Array.from(container.querySelectorAll("section")).find((s) =>
      s.textContent?.includes("Your hand"),
    )!;
    fireEvent.click(handSection.querySelector("button")!);

    const canvas = container.querySelector<HTMLElement>('[aria-label^="Collage canvas"]')!;
    const chip = () =>
      Array.from(canvas.querySelectorAll("button")).find((b) =>
        b.getAttribute("aria-label")?.startsWith("Source details for"),
      );
    expect(chip()).toBeDefined();
    fireEvent.click(chip()!);
    expect(canvas.textContent).toContain("public-domain");
    fireEvent.click(Array.from(canvas.querySelectorAll("button")).find((b) => b.textContent === "Flip back")!);
    expect(chip()).toBeDefined();
  });
});
