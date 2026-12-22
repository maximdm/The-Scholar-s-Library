// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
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

function region(name: string) {
  return within(screen.getByRole("region", { name }));
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(cleanup);

describe("AtlasIndex pagination", () => {
  it("gives every category its own section and only paginates the long ones", () => {
    render(<AtlasIndex groups={makeGroups({ thinkers: 20, ideas: 5, schools: 1, works: 3 })} />);
    // First page of each category, shown together: 12 + 5 + 1 + 3.
    expect(screen.getAllByRole("link")).toHaveLength(21);
    expect(region("thinkers").getByText(/Page 1 of 2/)).toBeTruthy();
    expect(region("ideas").queryByRole("navigation")).toBeNull();
    expect(region("schools").queryByRole("navigation")).toBeNull();
    expect(region("works").queryByRole("navigation")).toBeNull();
    expect(region("thinkers").getByText(/entries 1–12 of 20/)).toBeTruthy();
  });

  it("paginates one category without moving the others", () => {
    render(<AtlasIndex groups={makeGroups({ thinkers: 20, ideas: 5 })} />);
    fireEvent.click(region("thinkers").getByRole("button", { name: "Next →" }));
    expect(region("thinkers").getByText(/Page 2 of 2/)).toBeTruthy();
    expect(region("thinkers").getByText("thinkers 13")).toBeTruthy();
    expect(region("thinkers").queryByText("thinkers 1")).toBeNull();
    expect(region("ideas").getByText("ideas 1")).toBeTruthy();
    expect(region("thinkers").getByRole("button", { name: "Next →" })).toHaveProperty("disabled", true);
  });

  it("keeps category pages independent", () => {
    render(<AtlasIndex groups={makeGroups({ thinkers: 20, ideas: 20 })} />);
    fireEvent.click(region("thinkers").getByRole("button", { name: "Next →" }));
    expect(region("thinkers").getByText(/Page 2 of 2/)).toBeTruthy();
    expect(region("ideas").getByText(/Page 1 of 2/)).toBeTruthy();
  });

  it("resets every category when the search or section filter changes", () => {
    render(<AtlasIndex groups={makeGroups({ thinkers: 20, ideas: 20 })} />);
    fireEvent.click(region("thinkers").getByRole("button", { name: "Next →" }));
    fireEvent.click(region("ideas").getByRole("button", { name: "Next →" }));
    expect(region("thinkers").getByText(/Page 2 of 2/)).toBeTruthy();
    expect(region("ideas").getByText(/Page 2 of 2/)).toBeTruthy();

    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "thinkers" } });
    expect(region("thinkers").getByText(/Page 1 of 2/)).toBeTruthy();

    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "ideas" }));
    expect(region("ideas").getByText(/Page 1 of 2/)).toBeTruthy();
    expect(screen.queryByRole("region", { name: "thinkers" })).toBeNull();
  });

  it("hides the pager when a category fits on one page", () => {
    render(<AtlasIndex groups={makeGroups({ ideas: 3 })} />);
    expect(screen.queryByRole("navigation", { name: "ideas pagination" })).toBeNull();
  });

  it("searches quotes live (accent-insensitively) alongside entries", () => {
    render(
      <AtlasIndex
        groups={makeGroups({ thinkers: 2 })}
        quotes={[
          { id: "cannot-step-twice", text: "You cannot step twice into the same river.", attribution: "Heraclitus" },
          { id: "emile-line", text: "Émile must learn by doing.", attribution: "Jean-Jacques Rousseau" },
        ]}
      />,
    );
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "emile" } });
    expect(screen.getByText(/Quotes matching/)).toBeTruthy();
    expect(screen.getByText(/Émile must learn/)).toBeTruthy();
    expect(screen.queryByText(/same river/)).toBeNull();
    expect(screen.getByRole("link", { name: /Open the quote card/ }).getAttribute("href")).toBe("/quotes/emile-line");
  });
});
