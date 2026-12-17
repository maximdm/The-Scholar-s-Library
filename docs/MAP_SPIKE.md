# Spike report: vendored `@world-map/core`

**Date:** 2026-12-16
**Scope:** technical validation of ADR-0011 / `docs/PLAN.md` §4.5
**Verdict: GO-WITH-CAVEATS**

The library clones, installs, builds, typechecks, tests and imports cleanly on
Node v26.4.0 / npm 12.0.1 / git 2.53.0.windows.2. The built package is genuinely
SSR-safe, Three.js is lazily loaded, and `dist/react/index.js` + `dist/react/lite.js`
ship a `"use client"` directive, so the React entry is usable from a Next.js App
Router client component. The caveats are all integration/operational, not
showstoppers: a mandatory local build step, an optional `three` peer that a bundler
will still try to resolve, a nested `.git` in the vendored copy, CSS palettes that
must be overridden with our tokens, and an immature upstream (0 stars, 6 commits).
`react-simple-maps@5.0.6` is a viable fallback and is the only one of the two with a
built-in `Marker` (city-pin) API.

## Pinned commit

| Field | Value |
| --- | --- |
| Clone | `git clone --depth 1 https://github.com/countBreadedDice/world_map vendor/world-map` |
| HEAD | `3eb4e8454de012664a52cf5deba6bc5c66ffaa72` |
| Commit date | 2026-12-06 13:37:16 +0200 (GitHub API: 11:37:16Z) |
| Message | `feat: single 'primary' color themes the whole map cohesively` |
| Repo facts | created 2026-12-06, 6 commits, 0 stars, 0 forks, 0 open issues, default branch `main` |

GitHub's license auto-detection reports `Other`/`NOASSERTION` because `LICENSE` has
an extra paragraph appended; the file itself is standard MIT text (Copyright (c)
2026 World Map contributors). Treat the `LICENSE` file as authoritative.

## Commands run and outcomes

All commands run with working directory `vendor/world-map` unless stated otherwise.
`2>&1 | Tee-Object` was used to capture output; `$LASTEXITCODE` reported the status.

| Command | Outcome |
| --- | --- |
| `git clone --depth 1 … vendor/world-map` (repo root) | Success: "Cloning into 'vendor/world-map'...". No zip fallback needed. |
| `git rev-parse HEAD` / `git log -1` | `3eb4e8454de012664a52cf5deba6bc5c66ffaa72` |
| `npm install` | **Success, exit 0.** `added 198 packages, and audited 199 packages in 10s`, `found 0 vulnerabilities`. Warnings: deprecated `whatwg-encoding@3.1.1`; **npm 12 blocked install scripts for `esbuild@0.28.2` and `esbuild@0.25.12` (`postinstall: node install.js`) because they are not covered by `allowScripts`.** This did **not** break the build: `node_modules/@esbuild/win32-x64` (optional platform binary package) is present, so tsup's esbuild worked anyway. |
| `npm run build` | **Success, exit 0.** Chain: `npm run data:build && tsup && npm run copy:styles && npm run verify:package`. `data:build` → `Generated 177 countries, 7 continents, and 23 areas.` ESM build success in 1785 ms, DTS build in 10571 ms; `copy:styles` ran; `verify:package` printed `Verified dist exports, SSR SVG, client directives, and 6 lightweight modules.` See "Warnings" below. |
| `npm run typecheck` (`tsc --noEmit`) | **Success, exit 0**, no diagnostics. |
| `npm test` (`vitest run`) | **Success, exit 0**: `Test Files 7 passed (7)`, `Tests 39 passed (39)`, 1.48 s. Includes `tests/ssr.test.ts` (node environment, asserts `typeof window === "undefined"` and renders France SVG). |
| `node --input-type=module -e "…"` (self-referencing package imports) | **Success.** Node resolves `@world-map/core` through the package's own `exports` map (self-reference), so this tests the real export map. See "Exports discovered". |
| `node -e` with escaped quotes (first attempt at the themed-SSR check) | **Failed**: `SyntaxError: Invalid or unexpected token`. Cause: PowerShell native-argument quoting mangled `\"` inside the `-e` string, not a library problem. Retried via a temporary `spike-check.mjs` inside `vendor/world-map`, then deleted it. |
| `node spike-check.mjs` (temporary, now removed) | **Success.** Confirmed `import.meta.resolve` targets, a dark/gold Mediterranean SSR SVG (190,330 chars, contains `data-country-id="GR"`, `#e8c176`, `wm-theme-dark`, `<title>`), `resolveScope()` on `GR`/`IT`, and `resolveTheme('dark',{primary:'#e8c176'}).palette.countryFill === '#e8c176'`. |
| `npm pack --dry-run` | Success: 673 files, 1.5 MB tarball / 5.9 MB unpacked — the built `dist/` is included by the `"files": ["dist", …]` allow-list. |
| `git status --short` inside the vendored repo | `npm run build` regenerates the ~400 files under `src/data/**` with LF endings; git reports them as modified on Windows with "LF will be replaced by CRLF" warnings, but `git diff --numstat` shows **0 content-changing diffs**. Noise only. |

### Build warnings (non-fatal, worth knowing)

- `Module level directives cause errors when bundled, "use client" in "dist/react/index.js" was ignored.` and the same for `dist/react/lite.js`. These are Rollup notices about directives inside a bundled chunk. The directive **is** present as the first line of both built files, and `scripts/verify-package.mjs` asserts this (`assert(source.startsWith('"use client"'))`).
- `[plugin dts] Entry "renderers/{globe,pixel,svg}/index.d.ts" still references private shared type exports with no public re-export: MapRenderer, RenderModel, RendererCallbacks … avoid downstream TS2742 errors.` Only affects consumers of the `/svg`, `/pixel`, `/globe` subpath entries. Our recipe uses root + `/react`, which built without that warning.

## Package inspection

`package.json` (`@world-map/core@0.1.0`, `"type": "module"`):

- **Entries:** `main`/`module` → `./dist/index.js`, `types` → `./dist/index.d.ts`.
- **Exports map:** `.`, `./react`, `./react/lite`, `./vanilla`, `./svg`, `./pixel`, `./globe`, `./data/world`, `./data/continents/*`, `./data/areas/*`, `./data/countries/*`, `./styles.css` → `./dist/styles/base.css`, `./package.json`. Every JS entry has `types` + `import` conditions (import-only ESM; **no `require` condition**, so no `require("@world-map/core")`).
- **Scripts:** `data:build` (`tsx scripts/build-map-data.ts`), `data:validate`, `build` (the chain above), `copy:styles`, `verify:package`, `typecheck`, `test`, `test:watch`, `dev`, `demo:build`, `check` (validate + typecheck + test + build). No `prepare`/`prepack`/`prepublishOnly` — confirms ADR-0011's reason for vendoring.
- **Runtime deps:** `d3-geo ^3.1.1`, `topojson-client ^3.1.0`. **Optional peer deps:** `react >=18`, `react-dom >=18`, `three >=0.160` (all marked optional in `peerDependenciesMeta`).
- `sideEffects: ["**/*.css"]` — keeps the stylesheet from being tree-shaken.
- `files`: `dist`, `README.md`, `LICENSE`, `THIRD_PARTY_NOTICES.md`.
- `.gitignore`: `node_modules/`, `dist/`, `coverage/`, `.vite/`, `*.log`, `.DS_Store`. **`dist/` is gitignored upstream.**
- `README.md`: documents vanilla API, React/Next.js usage, scopes (`world`, `continent`, `area`, `countries`), `fit: "scope" | "world"`, `context: "none" | "world"`, partial datasets, theming (`theme`, `themeColors`, one `primary` color deriving the whole palette), `renderWorldMapToSvg()` for SSR, and the "no precise borders / no states or provinces" limitations.
- `examples/nextjs/` is a working App Router example: `package.json` has `"@world-map/core": "file:../.."` plus `next`, `react`, `react-dom`, **`three`**; `app/layout.tsx` imports `"@world-map/core/styles.css"`; `app/page.tsx` is `"use client"` and uses `WorldMap` from `@world-map/core/react` with `theme`, `themeColors`, `scope`, `data`, `colorScale`, `selectedIds`; `next.config.mjs` is empty (no special config).
- `LICENSE`: MIT. `THIRD_PARTY_NOTICES.md`: Natural Earth (public domain), `world-atlas` (ISC, Michael Bostock 2013–2019), `world-countries` (ODbL 1.0), plus a "boundaries and names are not an endorsement" statement.

### `dist/` inventory (produced by the build)

`dist/` contains **669 files / 5.6 MB** (including source maps and `.d.ts`):

| Path | Size | Notes |
| --- | --- | --- |
| `dist/index.js` | 23,595 B | Root entry; mostly re-exports + the inline 177-entry manifest |
| `dist/index.d.ts` | 2,113 B | Root types |
| `dist/react/index.js` | 1,216 B | Starts `"use client";` |
| `dist/react/lite.js` | 1,152 B | Starts `"use client";` |
| `dist/react/index.d.ts`, `dist/react/lite.d.ts` | 592 / 731 B | `WorldMapProps`, hook types |
| `dist/styles/base.css` | 3,534 B | CSS custom properties, light/dark palettes, container chrome |
| `dist/data/world.js` | 139 B | Re-export of the generated world dataset |
| `dist/data/continents/*.js` | 7 files | e.g. `europe.js` 90,659 B, `asia.js` 106,280 B, `africa.js` 103,960 B |
| `dist/data/countries/*.js` | 177 files | lowercase ISO2 names, e.g. `fr.js`, `gr.js` |
| `dist/data/areas/*.js` | 23 files | e.g. `southern-europe.js`, `western-asia.js`, `central-asia.js`, `northern-africa.js` |
| `dist/vanilla/index.js`, `dist/renderers/{svg,pixel,globe}/index.js` | present | Subpath entries |
| `dist/chunk-5RLQRN6C.js` | 476,564 B | Full-world geometry chunk, pulled in by root **and** `/react`, **not** by `/react/lite` or `/vanilla` |
| `dist/chunk-AYYBK4QZ.js` | 22,220 B | The only file with `import … from 'three'` (globe renderer) |

## Exports discovered (actual `Object.keys` from Node)

Self-referencing imports (`await import('@world-map/core')`, etc.) from inside
`vendor/world-map` on Node v26.4.0, with no DOM:

- **`@world-map/core`** → `DARK_THEME`, `LIGHT_THEME`, `THEME_CSS_VARS`, `FeatureIndex`, `applyThemeToElement`, `asDataset`, `createWorldMap`, `defineArea`, `interpolateColor`, `manifest`, `normalizeId`, `prefersDarkMode`, `renderWorldMapToSvg`, `resolveScope`, `resolveTheme`, `validateScope`, `world` (17 runtime exports). Types include `WorldMapOptions`, `WorldMapInstance`, `MapScope`, `RegionData`, `ThemePalette`, `StaticSvgOptions`, etc.
- **`@world-map/core/react`** → `WorldMap`, `useWorldMap`.
- **`@world-map/core/react/lite`** → `WorldMap`, `useWorldMap`.
- **`@world-map/core/vanilla`** → `createWorldMap`.
- **`@world-map/core/svg`** → `SvgRenderer`, `renderWorldMapToSvg`.
- **`@world-map/core/data/world`** → `default`, `world`; `@world-map/core/data/continents/europe` and `@world-map/core/data/countries/fr` → `default`, `dataset` (`MapDataset = { features: CountryFeature[] }`).

`import.meta.resolve` confirms `@world-map/core/styles.css` → `file:///…/vendor/world-map/dist/styles/base.css`, `/react` → `dist/react/index.js`, `/data/continents/europe` → `dist/data/continents/europe.js`.

Functional checks: `renderWorldMapToSvg({ width: 400, height: 200, scope: {type:'continent', id:'europe'}, data: {FR:82, DE:67} })` returned a 36,217-char `<svg … class="wm-svg wm-theme-light" …>` string with no DOM. `typeof window === "undefined"`, `typeof document === "undefined"` (Node 26 does expose `navigator` as an object). `resolveScope({type:'countries',ids:['GR','IT']}, new FeatureIndex(world))` returned the two GeoJSON features with `iso2`, `iso3`, `name`, `continent`, `subregion` properties.

## Assessment of the specific questions

**Does `dist/index.js` reference browser globals at import time (SSR safety)? No.**
`Select-String` over `dist/index.js` for `window|document|navigator|ResizeObserver|matchMedia|localStorage|HTMLElement|requestAnimationFrame` returned **zero matches**, and the entire static import graph loaded successfully in Node with `window`/`document` undefined. Browser access is confined to call time: `createWorldMap()` uses `document.querySelector`/`createElement`, `window.matchMedia` is guarded (`typeof window !== "undefined"`), and `prefersDarkMode()` in `src/core/theme.ts` returns `false` when `typeof window === "undefined"`. `renderWorldMapToSvg()` is a pure string renderer (uses `d3-geo.geoPath`), covered by `tests/ssr.test.ts` in a node environment. `verify:package` also renders SSR SVG from the built `dist/`.

**Is Three.js lazily loaded? Yes, at runtime.**
Only `dist/chunk-AYYBK4QZ.js` has a static `from 'three'` import (WebGLRenderer, Scene, …). It is reachable through `dist/renderer-ULDR7VRV.js`, which is loaded by `void import('./renderer-ULDR7VRV.js')` at line 195 of `dist/chunk-GT4JVNZ4.js`, **inside `if (mode === "globe")`**. `scripts/verify-package.mjs` walks the `/vanilla` lightweight static graph and asserts no `from "three"` appears in it. Failure of the lazy import is caught and shows "Globe mode could not load. Install the optional `three` dependency and try again." **Caveat:** webpack/Turbopack statically traverse literal dynamic imports and will try to resolve `three` at app build time even for SVG-only usage — this is why the upstream Next.js example lists `"three": "latest"`.

**Is the React entry usable as a `"use client"` component in Next.js? Yes.**
Both `dist/react/index.js` and `dist/react/lite.js` begin with `"use client";`. `WorldMap` renders a single `<div ref={ref} style={{width:'100%',height:'100%',minHeight:320,…style}} />`; `useWorldMap` creates the instance in `useEffect` (`createWorldMap(targetRef.current, latestOptions.current)`), destroys it on cleanup, and calls `instanceRef.current?.update(options)` from a dependency-free `useEffect` on **every render** — so scope/data/theme/period changes passed as props take effect. The upstream `examples/nextjs` app uses exactly this pattern with an empty `next.config.mjs`. Since the component does its DOM work in an effect, server rendering yields an empty div; use `renderWorldMapToSvg()` in a server component for the static first-paint SVG (PLAN §4.5), then mount the client component for interaction. No `next/dynamic(..., {ssr:false})` is needed for safety, only if you want to avoid the empty-div first paint.

**What exactly would the consuming app need?**
- `file:` dependency is the right choice: `"@world-map/core": "file:./vendor/world-map"` (mirrors upstream's `"file:../.."`). npm links local directory deps into `node_modules`; the package's `exports` map then resolves all subpaths and their `.d.ts` files. Build `vendor/world-map` **before** the app's `npm install`/`npm run build`, because every export target lives in `dist/` and `dist/` is gitignored upstream.
- A TS path alias is a weaker alternative: you would have to replicate the whole `exports` map (`"@world-map/core/*"` → `vendor/world-map/dist/*`), lose `types` condition resolution, and import the CSS by physical path. Prefer `file:`.
- Styles: `import "@world-map/core/styles.css";` in the root layout (upstream does this in `app/layout.tsx`). `sideEffects: ["**/*.css"]` protects it. Override `--wm-*` CSS variables via `className`, or pass `themeColors`.
- `three` must be resolvable to the bundler (see above) even though it never executes in SVG mode.
- No API keys, no network at runtime, no `transpilePackages` needed (dist is plain ESM JS + `.d.ts`).

**Risks (see the risk table below):** 0 stars / 6 commits, ODbL metadata, no point-marker API, modern borders, country-level only.

**Is `react-simple-maps` a viable fallback if this fails? Yes.**
Checked live: `react-simple-maps@5.0.6` (latest on npm), MIT, peer deps `react`/`react-dom` `^16.8 || 17 || 18 || 19`, ESM entry `dist/index.es.js` **starts with `"use client";`**, exports `ComposableMap`, `Geographies`, `Geography`, **`Marker`**, `Annotation`, `Line`, `Graticule`, `Sphere`, `ZoomableGroup`, `useGeographies`, `MapProvider`/`useMapContext`, plus `./core` and `./zoom` subpaths; runtime deps are `d3-geo`, `d3-zoom`, `d3-selection`, `topojson-client`, etc. It is actively published and would directly solve the city-pin gap. But it provides **no** choropleth color scale, unified theme palette, tooltips, legend, keyboard navigation, selection state or SSR SVG-string renderer — all of ADR-0011's "Good" consequences would have to be rebuilt, and geometry must be supplied as TopoJSON/GeoJSON (e.g. `world-atlas`). ADR-0011 considered and rejected this for exactly that reason. So: viable fallback, more work, and it would need a new ADR to change the accepted decision.

## Exact minimal integration recipe for the app

1. **One-time build (and in CI / after fresh clone):**

```powershell
cd vendor/world-map
npm install
npm run build     # produces dist/; Verify: "Verified dist exports, SSR SVG, client directives..."
```

2. **Root `package.json`** (app agent's responsibility, not changed by this spike):

```json
{
  "dependencies": {
    "@world-map/core": "file:./vendor/world-map",
    "three": "^0.171.0"
  }
}
```

Then `npm install` at the root. `three` is only present so the bundler can resolve the lazily-loaded globe chunk; keep `mode="svg"`.

3. **Root layout — stylesheet:**

```tsx
// app/layout.tsx
import "@world-map/core/styles.css";
import "./globals.css";
```

4. **Client component** (`components/atlas/ThoughtMap.tsx`):

```tsx
"use client";

import { WorldMap } from "@world-map/core/react";
import type { MapScope, RegionData } from "@world-map/core";

const GOLD = "#e8c176"; // from DESIGN.md Antique Gold token; keep it in a token module, not inline

const PRESETS: Record<string, MapScope> = {
  mediterranean: { type: "countries", ids: ["GR", "IT", "EG", "TR"] },
  asia: { type: "countries", ids: ["CN", "IN", "IR", "KZ", "UZ", "IQ"] },
  medieval: { type: "area", countries: ["FR", "DE", "IT", "ES", "GB", "EG", "MA", "IR", "IQ", "IN", "CN"] },
  world: { type: "world" },
};

export function ThoughtMap({ preset, data }: { preset: keyof typeof PRESETS; data: RegionData }) {
  return (
    <div style={{ height: 600 }}>
      <WorldMap
        mode="svg"
        scope={PRESETS[preset]}
        fit="world"           // "scope" | "world"
        context="world"       // noninteractive world context
        theme="dark"
        themeColors={{ primary: GOLD, background: "transparent" }}
        data={data}            // { GR: { value: 12, tooltip: "…", href: "/atlas?country=GR" }, … }
        colorScale={{ type: "linear", domain: [0, 20], range: ["#1b2433", GOLD] }}
        tooltip
        legend={{ title: "Thinkers per region" }}
        interactive={{ hover: true, select: true, keyboard: true, links: true }}
      />
      <p>modern borders for orientation only</p>
    </div>
  );
}
```

`useWorldMap` calls `instance.update(options)` on every render, so changing `preset`,
`data`, or a period filter is just a prop/state change — no imperative API needed.

5. **Static first-paint SVG** from a Server Component (`app/atlas/map/page.tsx`):

```tsx
import { renderWorldMapToSvg } from "@world-map/core";

const svg = renderWorldMapToSvg({
  width: 960, height: 500,
  theme: "dark",
  themeColors: { primary: "#e8c176" },
  scope: { type: "countries", ids: ["GR", "IT", "EG", "TR"] },
  fit: "world",
  context: "world",
  data: { GR: 12, IT: 9, EG: 4, TR: 3 },
  // includeStyles: false -> supply your own stylesheet
});
// render with dangerouslySetInnerHTML; library escapes labels/titles via escapeXml,
// so only feed it trusted internal frontmatter-derived values.
```

Verified: this exact shape produced a 190,330-char SVG containing `data-country-id="GR"`, the gold token, `wm-theme-dark`, and `<title>` elements.

6. **Smaller-bundle variant (optional):** `@world-map/core/react/lite` + `features`.
`features` accepts `MapDataset | CountryFeature[]`, so for the multi-continent presets
compose `features={[...europe.features, ...asia.features, ...africa.features]}` from
`@world-map/core/data/continents/{europe,asia,africa}` instead of importing the
476 KB full-world chunk. Note that `scope` ids must exist in the passed dataset.

## Licensing and attribution obligations

- **MIT** for the code: retain `vendor/world-map/LICENSE` (Copyright (c) 2026 World Map contributors) with any distributed build.
- **Natural Earth 4.1.0** Admin 0 country boundaries: public domain, https://www.naturalearthdata.com/about/terms-of-use/.
- **`world-atlas` (`countries-110m.json`):** ISC, copyright 2013–2019 Michael Bostock; copyright + permission notice must be retained.
- **`world-countries`:** ODbL 1.0 (names, ISO codes, regions, subregions). Retain attribution, comply with ODbL terms when publicly using or adapting the metadata database; the vendored `THIRD_PARTY_NOTICES.md` explicitly says it "does not replace the full license text". Our generated `dist/` data contains that derived metadata, so this is a real shipped-build obligation, not just a repo doc.
- Boundary/naming disclaimer: "Country boundaries, disputed areas, and naming do not represent an endorsement or geopolitical position"; plus our "modern borders for orientation only" caption (AGENTS.md / ADR-0011 / PLAN §4.5).
- `docs/THIRD_PARTY_NOTICES.md` already carries all of the above and **must ship with the app**; also ship `vendor/world-map/THIRD_PARTY_NOTICES.md` (it is in the package `files` list). No action taken on that file by this spike.

## Risks and mitigations

| Risk | Evidence | Mitigation |
| --- | --- | --- |
| Immature upstream: 0 stars, 0 forks, 6 commits, created 2026-12-06; GitHub reports `NOASSERTION` license | GitHub API | Pinned commit above; vendored copy is the maintained fork; add a CI step that rebuilds and runs `npm test`/`verify:package`; treat upgrades as manual. |
| Mandatory local build; `dist/` gitignored upstream; no `prepare` | `package.json`, `.gitignore` | Document `cd vendor/world-map && npm install && npm run build` in setup + CI; commit the built `dist/` in our repo or generate it in the deploy build. |
| npm 12 blocks `esbuild` postinstall scripts; other environments may not have the platform binary | `npm install` warning here (build still succeeded via `@esbuild/win32-x64`) | If a CI platform lacks the optional esbuild package, `npm install-scripts approve esbuild` in `vendor/world-map` or allow build scripts there. |
| Bundler resolution of the lazy `three` chunk | `dist/chunk-AYYBK4QZ.js` static `from 'three'`, reached via a literal dynamic import; upstream example installs `three` | Add `three` to app deps (or alias to false) even for SVG-only Phase 1. |
| Nested `.git` inside `vendor/world-map` while the project root is not a git repo | `git clone` created it | Decide later: remove nested `.git` and keep the hash in this report, or register a submodule. Otherwise a parent git repo will treat it as an embedded repo. |
| `file:` symlink + deployment tracing | `examples/nextjs/package.json` uses `file:../..` | Verify on Vercel/production build that `vendor/world-map/dist` is included (`outputFileTracingIncludes` if needed). Not tested here (out of spike scope). |
| CSS ships hardcoded light/dark palette (`#0b1220`, `#334155`), `border-radius: 12px`, `system-ui` font, box-shadow | `dist/styles/base.css` | Override `--wm-*` variables / pass `themeColors` from DESIGN.md tokens; `theme: "none"` if full CSS control is needed. Do not hardcode hex in components (AGENTS.md). |
| No point-marker API | `WorldMapOptions` in `dist/index.d.ts` has `features`, `scope`, `data`, `styles`, `labels`, `tooltip`, `legend`, `projection`, `interactive` — no markers/pins | Phase 1 = country choropleth + tooltips + links as ADR-0011 says; city pins need a custom projection-aligned overlay (projection names are `naturalEarth1`/`mercator`/`equirectangular`, but the instance does not expose the projection). `react-simple-maps` has `Marker` if this becomes blocking. |
| Modern borders, country-level only, 1:110m overview geometry, no states/provinces | README "Data and limitations", 177 country features | "modern borders for orientation only" caption; use ISO2 as orientation metadata only (AGENTS.md), never as a historical boundary claim. |
| `"use client"` Rollup warnings + renderer `.d.ts` TS2742 warnings | build log | Re-run `npm run verify:package` after any rebuild; consume only root + `/react`, not `/svg` etc. |
| Build rewrites `src/data/**` with LF on Windows, ~400 modified files in `git status` (0 content diffs) | `git diff --numstat` | Cosmetic; do not "fix" by committing vendored churn. |
| Full-world geometry chunk ~476 KB | `dist/chunk-5RLQRN6C.js` | Use `/react/lite` with composed continent datasets where bundle size matters (ADR-0011 bundle-size mitigation). |

## Recommendation

**Proceed with ADR-0011 as written (GO-WITH-CAVEATS).** Pin
`3eb4e8454de012664a52cf5deba6bc5c66ffaa72`, keep the built `dist/` available at
app build time, add `"@world-map/core": "file:./vendor/world-map"` **and** `three`
to the app's dependencies, import `@world-map/core/styles.css` in the root layout,
and use `@world-map/core/react` inside a `"use client"` component with
`renderWorldMapToSvg()` for the static first paint. Ship the notices. Track the
nested `.git`, symlink/deployment tracing, and the `three` resolution as explicit
app-scaffold checks. Re-evaluate `react-simple-maps@5.0.6` only if city pins become
a Phase-1 requirement or the local build step proves unworkable in CI (which would
require a new ADR superseding ADR-0011, per AGENTS.md).
