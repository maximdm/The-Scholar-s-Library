// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { ThoughtMap } from "@/components/atlas/ThoughtMap";
import type { MapEntry } from "@/lib/graph/map-entries";

afterEach(cleanup);

const entries: MapEntry[] = [
  { country: "GR", slug: "pythagoras", title: "Pythagoras", href: "/atlas/thinkers/pythagoras", kind: "thinker", era: "ancient-greece", region: "mediterranean", place: "Samos" },
  { country: "GR", slug: "flux", title: "Flux", href: "/atlas/ideas/flux", kind: "idea", era: "ancient-greece", region: "mediterranean" },
  { country: "IN", slug: "nagarjuna", title: "Nagarjuna", href: "/atlas/thinkers/nagarjuna", kind: "thinker", era: "asian-thought", region: "india" },
];

describe("ThoughtMap", () => {
  it("selects a country on the map and lists its entries", () => {
    const { container } = render(<ThoughtMap entries={entries} />);
    const greece = container.querySelector('[data-country-id="GR"]');
    expect(greece).toBeTruthy();

    fireEvent.click(greece!);

    expect(screen.getByRole("heading", { name: "Greece" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Pythagoras" }).getAttribute("href")).toBe(
      "/atlas/thinkers/pythagoras",
    );
    expect(screen.getByRole("link", { name: "Flux" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Nagarjuna" })).toBeNull();
  });

  it("filters the map and the country list together", () => {
    const { container } = render(<ThoughtMap entries={entries} />);

    fireEvent.click(screen.getByRole("button", { name: "idea" }));

    expect(container.querySelector('[data-country-id="IN"][role="button"]')).toBeNull();

    fireEvent.change(screen.getByLabelText("Search entries"), { target: { value: "flux" } });
    const list = screen.getByRole("complementary", { name: "Entry list" });
    expect(within(list).getByRole("button", { name: /Greece/ })).toBeTruthy();
  });

  it("applies the Asia view preset from frontmatter regions", () => {
    render(<ThoughtMap entries={entries} />);
    fireEvent.click(screen.getByRole("button", { name: "Asia" }));

    const list = screen.getByRole("complementary", { name: "Entry list" });
    expect(within(list).getByRole("button", { name: /India/ })).toBeTruthy();
    expect(within(list).queryByRole("button", { name: /Greece/ })).toBeNull();
  });

  it("selects a country from the side list", () => {
    render(<ThoughtMap entries={entries} />);
    const list = screen.getByRole("complementary", { name: "Entry list" });

    fireEvent.click(within(list).getByRole("button", { name: /India/ }));

    expect(screen.getByRole("heading", { name: "India" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Nagarjuna" })).toBeTruthy();
  });

  it("never hands an unsupported country id to the map library (MQ regression)", () => {
    const withTerritory: MapEntry[] = [
      ...entries,
      { country: "MQ", slug: "fanon", title: "Frantz Fanon", href: "/atlas/thinkers/fanon", kind: "thinker", era: "modern", region: "global", place: "Fort-de-France" },
    ];
    const { container } = render(<ThoughtMap entries={withTerritory} />);
    expect(container.querySelector('[data-country-id="GR"]')).toBeTruthy();
    expect(container.querySelector('[data-country-id="MQ"]')).toBeNull();
  });
});
