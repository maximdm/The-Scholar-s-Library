# ADR-0011: Use @world-map/core for a geographic Atlas map

**Status:** Accepted
**Date:** 2026-12-16
**Deciders:** Project owner

## Context

The owner supplied `https://github.com/countBreadedDice/world_map` and asked us to use it for the
map. The library is a **geographic** country-level map renderer (SVG, pixel, Three.js globe) with
React/Next.js bindings, SSR SVG output, scopes, choropleths, tooltips, selection, keyboard
navigation and unified theming. It is **not** a concept/knowledge-graph library, so it cannot
replace the React Flow mind map agreed in ADR-0008. The owner confirmed the intent: keep the
concept graph and add a separate geographic **Map of Thought** page.

Package facts checked at decision time:

- Code license: **MIT**.
- Published on npm: **no** (`@world-map/core` returns 404). `dist/` is gitignored and there is no
  `prepare`/`prepack` script, so `npm install github:...` will not produce a usable package.
- Geometry: Natural Earth 1:110m (public domain) via `world-atlas` (ISC).
- Country metadata: `world-countries` (ODbL 1.0) — attribution must be retained.

## Considered Options

- **@world-map/core (vendored)** — accessible SVG renderer, SSR support, one config for theming,
  React client component already written for Next.js. Requires a local build step.
- **react-simple-maps / d3-geo** — mature geographic primitives, but we would build interactions,
  theming and accessibility ourselves.
- **Custom SVG** — maximum control, highest effort.
- **Static map image** — no interaction, rejected.

## Decision

Vendor the repository into `vendor/world-map`, build it locally (`npm install && npm run build`
inside the vendored copy), and consume the built package from the app via a `file:` dependency or
a TypeScript path alias. Use the **SVG renderer** in Phase 1, dark theme with the Scholar's Library
gold as `themeColors.primary`, and a Mediterranean-focused scope with world context.

The React Flow concept graph (ADR-0008) remains the "Concept Graph" view. The new page offers a
Map / Concept Graph switch, so both surfaces are reachable from one place.

## Consequences

**Good**

- Accessible, SSR-safe geographic map with theming that already matches our design tokens.
- Country-level values can drive a choropleth of "thinkers per region" with tooltips and links to
  article lists.
- No runtime service or API key; geometry ships with the package.

**Bad**

- Vendored dependency needs a build step and version pinning; updates are manual.
- The library is **country-level with modern borders**, which is anachronistic for Ancient Greece
  and Rome. Phase 1 must label it "modern borders for orientation only".
- **City pins are not a built-in feature.** Phase 1 therefore uses country-level fills, tooltips
  and links; city markers (Miletus, Athens, Alexandria…) shown in the design require a custom
  projection-aligned overlay layer and are a follow-up.
- Globe and pixel renderers are deferred; they add Three.js and canvas complexity without game
  value.

**Risks & mitigations**

- *Licensing:* retain MIT notice plus Natural Earth / world-atlas / ODbL attributions in
  `docs/THIRD_PARTY_NOTICES.md`, shipped with the app.
- *Bundle size:* import the lite React entry point and partial Europe dataset where possible.
- *SSR hydration:* render static SVG on the server for the initial view, then mount the client
  component for interaction.

## Implementation notes

- Route: `app/atlas/map/page.tsx`; client component `components/atlas/ThoughtMap.tsx`.
- **Scope update (owner-supplied Asian Thought + Dark Ages, Bright Thought):** the map must support
  Mediterranean, Asia (China, India, Persia, Central Asia, Iraq), and medieval-world views (Europe,
  North Africa, Near East, India, China) plus a world fit, with view presets in the filter panel.
  `region` tags in frontmatter drive the presets; a `500–900` / `1000–1400` period control driven by
  `ScenarioDef.periodStart`/`periodEnd` dims out-of-period thinkers.
- Theme: `theme: "dark"`, `themeColors.primary = DESIGN.md` Antique Gold `#e8c176`, backgrounds
  from the Ink Night / Deep Ink surface scale.
- Data shape: `{ [ISO2]: { value: number, tooltip: string, href: string } }`, derived from each
  thinker article's `place` frontmatter.
- Add `docs/THIRD_PARTY_NOTICES.md` to the shipped build.

## Related decisions

- ADR-0008 (concept graph stays), ADR-0005 (design source of truth), ADR-0007 (frontmatter supplies
  place data).
