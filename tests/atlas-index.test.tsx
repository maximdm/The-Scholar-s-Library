// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AtlasIndex } from "@/components/atlas/AtlasIndex";
import type { AtlasGroup } from "@/components/atlas/AtlasIndex";

function makeGroups(counts: Record<string, number>): AtlasGroup[] {
  return Object.entries(counts).map(([section, count]) => ({
    section,
    title: section,
    blurb: `All ${section}`,
    entries: Array.from({ length: count }, (_, i) => ({
      slug: `${section}-${i + 1}`,
      title: `${section} ${i + 1}`,
      summary: `Summary ${i + 1}`,
      eraLabel: "Era",
      href: `/atlas/${section}/${section}-${i + 1}`,
    })),
  }));
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(cleanup);

describe("AtlasIndex pagination", () => {
  it("shows only one page of entries and disables Previous on the first page", () => {
    render(<AtlasIndex groups={makeGroups({ thinkers: 20, ideas: 5 })} />);
    expect(screen.getAllByRole("link")).toHaveLength(12);
    expect(screen.getByText(/Page 1 of 3/)).toBeTruthy();
    expect(screen.getByText(/entries 1–12 of 25/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "← Previous" })).toHaveProperty("disabled", true);
  });

  it("moves to the next page and carries the group across a page boundary", () => {
    render(<AtlasIndex groups={makeGroups({ thinkers: 20, ideas: 5 })} />);
    fireEvent.click(screen.getByRole("button", { name: "Next →" }));
    expect(screen.getByText(/Page 2 of 3/)).toBeTruthy();
    expect(screen.getByText("thinkers 13")).toBeTruthy();
    expect(screen.getByText("ideas 4")).toBeTruthy();
    expect(screen.queryByText("ideas 5")).toBeNull();
    // The heading keeps the full group count even when the page holds a slice.
    expect(screen.getByText(/20 · All thinkers/)).toBeTruthy();
  });

  it("disables Next on the last page", () => {
    render(<AtlasIndex groups={makeGroups({ ideas: 13 })} />);
    fireEvent.click(screen.getByRole("button", { name: "Next →" }));
    expect(screen.getByText(/Page 2 of 2/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Next →" })).toHaveProperty("disabled", true);
  });

  it("returns to the first page when the search or section filter changes", () => {
    render(<AtlasIndex groups={makeGroups({ thinkers: 20, ideas: 5 })} />);
    fireEvent.click(screen.getByRole("button", { name: "Next →" }));
    expect(screen.getByText(/Page 2 of 3/)).toBeTruthy();

    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "thinkers" } });
    expect(screen.getByText(/Page 1 of 2/)).toBeTruthy();

    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "thinkers" }));
    expect(screen.getByText(/Page 1 of 2/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "← Previous" })).toHaveProperty("disabled", true);
  });

  it("hides the pager when everything fits on one page", () => {
    render(<AtlasIndex groups={makeGroups({ ideas: 3 })} />);
    expect(screen.queryByRole("navigation", { name: "Atlas pagination" })).toBeNull();
  });
});
