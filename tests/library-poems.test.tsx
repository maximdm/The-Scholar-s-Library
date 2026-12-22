// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LibraryPoemExplorer } from "@/components/poems/LibraryPoemExplorer";

afterEach(cleanup);

describe("LibraryPoemExplorer", () => {
  it("reads the full text of the preselected poem by section", async () => {
    render(<LibraryPoemExplorer initialPoemId="eminescu-letter-iii" />);

    // Picker shows the whole shelf, including the newest epics.
    expect(screen.getByRole("button", { name: /Paradise Lost/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /The Iliad/ })).toBeTruthy();

    // Read mode loads the preselected work's first section in full.
    expect(await screen.findByText(/Once upon a time a Sultan/)).toBeTruthy();
    expect(screen.getByLabelText(/Section/)).toBeTruthy();
  });

  it("plays next-verse rounds on the same poem without a second picker", async () => {
    render(<LibraryPoemExplorer initialPoemId="eminescu-letter-iii" />);

    fireEvent.click(screen.getByRole("button", { name: "Play next-verse rounds" }));

    expect(await screen.findByText(/What comes next\? Choose a card\./)).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Choose a work" })).toBeNull();
  });
});
