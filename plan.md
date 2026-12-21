# Implementation Plan

> **Short, actionable entry point.** The exhaustive specification is `docs/PLAN.md`; this file is
> the "what do I build next" guide. If they ever disagree, `docs/PLAN.md` and the ADRs win.

## Status

**Phase 1 is complete (M1–M6).** 109 tests pass, the build is clean, all 18 routes return 200, and Verse Relay is verified against the live Supabase project.

Phase 3 catalogue (2026-12-21): all 38 registered scenarios are now implemented with verified
eight-quote pools, roster records, finales and reward cards, plus 55 new atlas articles and
unlock grants; the suite is 261 tests.

Phase 0 delivered: product constitution, semantic design system, 116 generated Stitch screens,
14 ADRs, 12 campaigns / 38 scenarios across four surfaces, third-party notices, and the full spec.

Phase 1a delivered: Next.js + TS + Tailwind + Vitest scaffold with `DESIGN.md` tokens, the
data-driven registry, Zod content contracts, a pure tested game engine, the MDX article pipeline,
one playable scenario, one long-form article, one concept graph, one geographic map page, the
versioned progress record, the vendored map library built locally, and ADR-0015 / ADR-0016
(evidence behind `verified`, and the progress record shape).

Phase 1b delivered: three additional verified quote pools (32 quotes), 11 person records, a
`content/quotes` aggregator, and the `/campaign` hub with a local-progress summary.

Phase 1d delivered: 5 new articles across thinkers/ideas/schools, a generic article route, real
hybrid access (`ScholarsNotes`), a filtered concept graph with node detail and article links, a
Map/Concept Graph switch, frontmatter-derived map values, unlock grants, and notices shipped via
`prebuild`.

Phase 1c delivered: Supabase migration + setup guide, typed Realtime event contract,
server-authoritative engine, idempotent reducer, Realtime/polling transport, 3 Route Handlers,
lobby/round/results/rematch UI, 8 public-domain passages, and ADR-0017.

**Verified:** `npm test` (14 suites / 93 tests), `npm run typecheck`, `npm run build`,
`npm run supabase:check` (9/9) and `npm run supabase:verify` (10/10) against the live project,
including a private Realtime WebSocket subscription with an anonymous-user JWT and a full
4-player 8-round match.

Phase 1e delivered: `lib/collage/` (deck derivation from the verified library, seeded shuffle,
pure reducer, versioned localStorage, Markdown/SVG export), a client-only `CollageDesk` with drag
and keyboard placement, a reading-order line, save/export and the designed overlay states.
`/collage` is live. **Verified:** 106 tests (15 suites), clean typecheck and build, 0 `fetch` calls
in the client component.

| Source of truth | File |
| --- | --- |
| Vision, guardrails, sitemap, backlog | `.stitch/SITE.md` |
| Visual tokens and page patterns | `DESIGN.md` |
| Technical decisions | `docs/adr/` |
| Full product/content/delivery spec | `docs/PLAN.md` |
| Stitch project & screen inventory | `.stitch/metadata.json` |
| Screen index and suggestion state | `.stitch/designs/README.md` |
| Licensing obligations | `docs/THIRD_PARTY_NOTICES.md` |
| Agent conventions | `agents.md` |
| Milestone tracking | `milestones.md` |

Stitch project: https://stitch.withgoogle.com/projects/17319456948723284114

## Confirmed stack and constraints

| Area | Decision |
| --- | --- |
| Framework | Next.js App Router + TypeScript |
| Testing | Vitest (node for logic, jsdom for components) |
| Multiplayer | Supabase Realtime, **4 players** |
| Content | Typed TS quote datasets + MDX long-form articles, English |
| Concept map | Custom SVG with deterministic force layout, derived from MDX frontmatter (ADR-0018) |
| Geographic map | Vendored `@world-map/core`, SVG renderer |
| Access model | Hybrid: open summaries, gameplay-unlocked deep notes |
| Design | Stitch-generated screens + `DESIGN.md` tokens |
| Collage | Client-only, unscored, local save + export |

Non-negotiables: ADR-0012 accuracy rules, ADR-0013 rights clearance, ADR-0010 data-driven
registry, ADR-0006 pure game engine. See `agents.md` for the full checklist.

## Running it

```
npm install
npm run dev          # http://localhost:3000
npm test
npm run typecheck
npm run build
```

On a fresh clone, build the vendored map library **before** `npm install`:

```
cd vendor/world-map
npm install
npm run build
```

See `docs/MAP_SPIKE.md` for why (the package is not on npm and `dist/` is gitignored).

### Implemented layout

```
app/                     # layout, hub, campaign/[scenario], atlas/thinkers/[slug], mind-map, map
components/game/         # QuizRound, QuoteCard, AnswerOption, TimerRing, ScoreHUD
components/atlas/        # ArticleLayout, GraphCanvas, ThoughtMap
components/mdx/          # approved MDX components
components/shell/        # AppHeader
content/                 # people.ts, quotes/, thoughts/thinkers/*.mdx
lib/campaign/            # registry.ts (12 campaigns, 38 scenarios)
lib/content/             # schema.ts (Zod), types.ts, loader.ts
lib/game/                # types, scoring, answer-matching, rounds, build-rounds
lib/graph/               # build.ts (frontmatter-derived nodes/edges)
lib/progress/            # types, merge, storage (versioned localStorage)
lib/design/              # tokens.ts (runtime literal values for map / SVG APIs)
tests/                   # 9 Vitest suites
vendor/world-map/        # vendored @world-map/core, built locally
```

## Build order

### 1. Foundation (Phase 1a) ✅ done
- Scaffold Next.js + TS + Vitest + Tailwind.
- Map `DESIGN.md` tokens into the Tailwind theme **once**; components use token names only.
- Build `lib/campaign/registry.ts`, content schemas, MDX pipeline and Zod frontmatter validation.
- Build `lib/game/` pure engine (rounds, scoring, answer matching) with full unit coverage.
- Vendor `@world-map/core` into `vendor/world-map` and document its local build step.
- **Done when:** `npm test` is green and a token-driven component gallery renders.

### 2. Campaign playable (Phase 1b) ✅ done
- Generic `app/campaign/[scenario]/page.tsx` driven by the registry.
- The four Phase 1 scenarios: The King of Elements, The Geometer's Court, The Measure of the World,
  Politicizing Philosophizing — with explanations, chips and collectibles.
- Local progress and unlock computation; campaign hub at `/campaign`.
- **Done when:** each scenario is completable with stars and grants the correct deep blocks. ✅

### 3. Four-player Verse Relay (Phase 1c) ✅ done
- Supabase schema/RLS (**load the Supabase Postgres best-practices skill before writing SQL**) — done.
- Room Route Handlers, Realtime channels, lobby, live round, reveal, results, rematch — done.
- **Done when:** four browsers join by code and complete eight synchronised rounds. ✅ Verified
  against the live Supabase project (`npm run supabase:verify`, 10/10).

### 4. The Atlas (Phase 1d) ✅ done
- `ArticleLayout`, `ScholarsNotes`, `SourceNote`, `VerifiedBadge`, `RightsNote`.
- First long-form articles, idea entries and the Stoicism school article.
- Concept graph (custom SVG, deterministic layout) with filters, node detail and article links.
- Geographic Map of Thought with themed country values, tooltips, article links and the
  Map / Concept Graph switch. Ship third-party notices.
- **Done when:** a reader can browse an article, trace a concept, locate a thinker geographically,
  and follow an unlock into play. ✅

### 5. The Collage Desk (Phase 1e) ✅ done
- `lib/collage/` deck derivation, seeded shuffle, pure reducer, export and versioned localStorage.
- Canvas with drag **and** keyboard placement; reading-order line; text/SVG export.
- **Done when:** a player can draw five cards, arrange a thought, save locally and export it, with
  no network calls and no scoring. ✅

### 6. Phase 1 release gate ✅ done
- Cross-surface navigation, mobile variants, accessibility pass, reduced motion.
- Content-integrity, rights, registry, graph and unlock tests all green.
- **Done when:** all four surfaces are usable end to end on desktop and mobile. ✅
- CI (`.github/workflows/ci.yml`) enforces the gates; only a visual eyeball of four tabs remains.

### 7. Depth (Phase 2)
- Auth, cloud progress, leaderboards, daily challenge, accessibility audit.
- Asian Thought (3 scenarios), Dark Ages Bright Thought (4), then Renaissance, Enlightenment Salon
  and the Long 19th Century. Each added as **registry data**, not engine code.

### 8. Full catalogue (Phase 3)
- Remaining five campaigns, ~130 more articles, general period slider, all map presets.
- Power-ups, achievements, multilingual packs, content tool, eight-player rooms, extra relay modes.

## Adding any new campaign or scenario

1. Create the registry entry (campaign container + scenario ids, roster, quote pool, question kinds,
   unlock grants, `periodStart`/`periodEnd`).
2. Add verified quote items with `caveat`, `verified: true`, `rightsStatus` and `scenarioIds`.
3. Add or reuse long-form articles; add graph edges via frontmatter `related`.
4. Add `place` / `country` / `region` for the map.
5. Run the integrity suite; no engine or page-code changes needed.

## Definition of done for implementation

- Tokens come from `DESIGN.md`, never invented in components or Stitch generation prompts.
- Every shipped quote passes the accuracy gate (ADR-0012) and rights gate (ADR-0013).
- One article per entity; cross-campaign reuse adds edges, not duplicates.
- `npm test` green; manual E2E checks recorded in `milestones.md`.
- `docs/THIRD_PARTY_NOTICES.md` ships with the build.
- New architectural choices get an ADR before implementation.

## Non-goals for Phase 1

Payments, native apps, user-generated articles, moderation, i18n, shareable collages, and
speculative campaigns the owner has not supplied.
