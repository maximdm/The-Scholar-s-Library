import { describe, expect, it } from "vitest";
import { manifest, renderWorldMapToSvg, resolveTheme } from "@world-map/core";
import { ANTIQUE_GOLD } from "@/lib/design/tokens";
import { loadAllArticles } from "@/lib/content/loader";
import { normalizeCountryCode } from "@/lib/graph/map-entries";

/** ADR-0011 / MAP_SPIKE.md: the vendored library must be SSR-safe with no DOM. */
describe("vendored @world-map/core", () => {
  it("resolves through the app's node_modules and imports without a DOM", () => {
    expect(typeof window).toBe("undefined");
    expect(typeof renderWorldMapToSvg).toBe("function");
  });

  it("renders a static SVG string server-side", () => {
    const svg = renderWorldMapToSvg({
      width: 400,
      height: 200,
      theme: "dark",
      themeColors: { primary: ANTIQUE_GOLD },
      scope: { type: "countries", ids: ["GR", "IT"] },
      data: { GR: 12, IT: 9 },
    });
    expect(svg).toContain("<svg");
    expect(svg).toContain("wm-theme-dark");
    expect(svg).toContain("data-country-id=\"GR\"");
  });

  it("uses the DESIGN.md gold as the theme seed", () => {
    expect(resolveTheme("dark", { primary: ANTIQUE_GOLD }).palette.countryFill).toBe(ANTIQUE_GOLD);
  });

  it("supports every country code the atlas actually uses (after normalisation)", () => {
    const supported = new Set(manifest.map((country) => country.id));
    const used = new Set(
      loadAllArticles()
        .map((article) => normalizeCountryCode(article.frontmatter.country))
        .filter((code) => code.length === 2),
    );
    expect([...used].filter((code) => !supported.has(code))).toEqual([]);
  });
});
