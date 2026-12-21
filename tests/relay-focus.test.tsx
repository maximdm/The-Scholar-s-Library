// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { FocusToggle } from "@/components/relay/FocusToggle";
import { useFocusMode } from "@/lib/relay/useFocusMode";

function Harness() {
  const { focus, setFocus } = useFocusMode();
  return <FocusToggle focus={focus} onToggle={() => setFocus((value) => !value)} />;
}

afterEach(() => {
  cleanup();
  document.body.style.overflow = "";
});

describe("focus mode", () => {
  it("locks page scroll until the verse is dismissed", () => {
    render(<Harness />);
    const toggle = screen.getByRole("button", { name: "⛶ Focus verse" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(document.body.style.overflow).toBe("");

    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "✕ Exit focus" }).getAttribute("aria-pressed")).toBe("true");
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByRole("button", { name: "⛶ Focus verse" })).toBeTruthy();
    expect(document.body.style.overflow).toBe("");
  });
});
