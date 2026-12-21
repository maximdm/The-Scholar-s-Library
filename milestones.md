# Milestones

Trackable delivery checkpoints for **The Scholar's Library**. Statuses: **Done**, **In progress**,
**Blocked**, **Planned**. Update the status and check off exit criteria as work lands; never delete
a milestone — mark it Superseded in a new entry instead.

Detailed spec: `docs/PLAN.md` §9. Execution sequence: `plan.md`. Conventions: `agents.md`.

## Summary

| ID | Milestone | Phase | Status | Depends on |
| --- | --- | --- | --- | --- |
| M0 | Design & planning complete | 0 | **Done** | — |
| M1 | Foundation & vertical slice | 1a | **Done** | M0 |
| M2 | Campaign playable | 1b | **Done** | M1 |
| M3 | Four-player Verse Relay | 1c | **Done** | M1 |
| M4 | The Atlas | 1d | **Done** | M1 |
| M5 | The Collage Desk | 1e | **Done** | M1 |
| M6 | Phase 1 release gate | 1 | **Done** | M2, M3, M4, M5 |
| M7 | Depth | 2 | **In progress** | M6 |
| M8 | Full catalogue | 3 | **In progress** | M7 |

M2–M5 are independent of each other and can be worked in parallel after M1.

---

## M0 — Design & planning complete ✅

**Status:** Done (2026-12-16)

Delivered:
- `.stitch/SITE.md` constitution with confirmed owner decisions
- `DESIGN.md` semantic design system with exact tokens and page patterns
- 116 generated Stitch screens (desktop + mobile), inventory in `.stitch/metadata.json`
- 14 ADRs in `docs/adr/`
- `docs/PLAN.md` full product, content and delivery spec
- `docs/THIRD_PARTY_NOTICES.md`
- `plan.md`, `agents.md`, `milestones.md`

Scope frozen: 12 campaigns / 38 scenarios, four surfaces, all rosters approved, binding accuracy
and rights rules.

**Exit:** owner approved docs and screens. ✅

---

## M1 — Foundation & vertical slice (Phase 1a) ✅

**Status:** Done (2026-12-16) · **Depends on:** M0

Deliverables:
- Next.js App Router + TypeScript + Tailwind + Vitest scaffold
- `DESIGN.md` tokens mapped into the app theme once
- `lib/campaign/registry.ts`, content schemas, MDX pipeline with Zod frontmatter validation
- Pure `lib/game/` engine with full unit coverage
- `@world-map/core` vendored into `vendor/world-map`, built locally, commit pinned
- Component gallery rendering token-driven primitives

Exit criteria:
- [x] `npm test` green — 9 suites, 56 tests
- [x] `npm run build` and `npm run typecheck` clean
- [x] Token-driven UI renders — `/`, `/campaign/king-of-elements`,
  `/atlas/thinkers/pythagoras`, `/atlas/mind-map`, `/atlas/map` all return 200
- [x] Registry integrity test passes with the 12 campaigns / 38 scenarios registered

Vertical slice delivered beyond the foundation: one playable scenario (The King of Elements),
one long-form MDX article (Pythagoras), one concept graph, and one geographic map page — proving
the end-to-end path before the remaining 37 scenarios and ~130 articles are authored.

Spike result: `@world-map/core` vendored and built locally at commit
`3eb4e8454de012664a52cf5deba6bc5c66ffaa72`; **GO-WITH-CAVEATS**. See `docs/MAP_SPIKE.md`.
ADR-0015 (evidence behind `verified`) and ADR-0016 (progress record shape) were written here.

Risks realised: Vitest `@/` alias needed a Windows-safe `fileURLToPath` root (fixed); the map's
`MapScope` needs a mutable `ids` array (fixed). Remaining: vendored `dist/` must be built before
app install on a fresh clone, and deployment tracing of the `file:` dependency is untested.

References: `docs/PLAN.md` §9 Phase 1a, ADR-0001, 0002, 0006, 0007, 0010, 0011, 0015, 0016.

---

## M2 — Campaign playable (Phase 1b) ✅

**Status:** Done (2026-12-16) · **Depends on:** M1

Deliverables:
- Generic `app/campaign/[scenario]/page.tsx` driven by the registry
- Four Phase 1 scenarios: The King of Elements, The Geometer's Court, The Measure of the World,
  Politicizing Philosophizing
- Explanations on reveal, collectible chips, hint economy, stars, local progress and unlocks

Exit criteria:
- [x] Each of the four Phase 1 scenarios completable end to end with a star result
- [x] Unlock computation grants the correct deep blocks (King of Elements → `pythagoras`)
- [x] No build/type errors; answer options are buttons with `aria-pressed` and focus rings
- [x] Campaign hub lists all 12 campaigns / 38 scenarios with playable vs registered status

Delivered: three new verified quote pools (8 lines each, 32 total quotes), 11 new person records,
`content/quotes/index.ts` aggregator, a generic campaign hub at `/campaign` with a local-progress
summary, and a registry test asserting every implemented scenario has a full eight-round pool.

**Verified:** 57 tests, clean typecheck and build, HTTP 200 on all 10 routes; each new scenario page
renders its first quote text.

Note: the other three implemented scenarios have `unlocks: []` — their atlas articles are not
authored yet, so no deep blocks can be granted. This is intentional and consistent with the registry
integrity test (M4 work).

Risks: attribution accuracy on every line; registry resolution.

References: `docs/PLAN.md` §3.1–3.4, §3.8, ADR-0006, 0010, 0012, 0015.

---

## M3 — Four-player Verse Relay (Phase 1c) ✅

**Status:** Done (2026-12-16) · **Depends on:** M1

Deliverables:
- Supabase project, schema, indexes and RLS (Postgres best-practices skill loaded first)
- Room Route Handlers, Realtime channels, lobby, live round, reveal, results, rematch
- Public-domain passage packs

Exit criteria:
- [x] Four players join by code and complete eight synchronised rounds (verified end to end over HTTP
  with the production server: 8 reveals, `match:end`, rematch)
- [x] Scores use server receipt time, not client time (engine uses `ctx.now`; command-schema test
  proves `score`/`receivedAt` fields are stripped)
- [x] Clients cannot self-grant; reducers idempotent on duplicate events (no client write policies,
  25 dedicated tests, duplicate/out-of-order replay covered)
- [x] Live Supabase project provisioned and verified (`npm run supabase:check` and
  `npm run supabase:verify` both fully green); the only remaining manual step is opening four real
  browser tabs to confirm the UI visually

Delivered: `supabase/migrations/0001_verse_relay.sql` (6 tables, 13 indexes, RLS on all six + 3
`realtime.messages` policies, explicit GRANTs, no client write path); `docs/SUPABASE_SETUP.md`;
`lib/realtime/contract.ts` (typed commands/events/passages), `lib/relay/engine.ts` (server authority),
`lib/realtime/reducer.ts` (idempotent replay), `lib/relay/store.ts` (memory + Supabase jsonb adapter),
`lib/realtime/broadcast.ts` (`httpSend` + persist/Replay), `lib/realtime/useRelay.ts` (Realtime or
polling fallback); 3 Route Handlers; lobby, live round, results and rematch UI; 8 public-domain
passages; ADR-0017; `.env.example`.

**Verified:** 90 tests (13 suites), clean typecheck and build, HTTP 200 on all UI/API routes, and a
scripted 4-player / 8-round match with server-computed deltas (correct 240 pts, wrong −30 pts).

**Live provisioning complete:** the owner installed the Supabase CLI (`3.6.0`), ran
`supabase login`, enabled anonymous sign-ins, and both migrations were pushed with
`npm run supabase:push` (CLI accepted the numeric `0001_`/`0002_` filenames). `npm run
supabase:check` reports all 9 checks PASS, including `client cannot read state table → HTTP 401`
(RLS/grants correct). `npm run supabase:verify` reports all 10 live checks PASS: anonymous
sign-in, room creation in supabase mode, Realtime broadcast delivered, membership bridge row,
authoritative state persisted, private channel `SUBSCRIBED` over WebSocket with the member JWT,
4 players / 8 rounds / `match:end`, client hydration from state, and rematch.

Additional work done while inspecting: migration `0002_relay_realtime_membership.sql` (the
`relay_room_members` bridge + corrected Realtime Authorization policies, because Phase 1 uses
jsonb state and guest ids, not `rooms`/`room_players`); `authUserId` linkage from anonymous auth to
the join/create commands; best-effort broadcast (fixes a "Missing messages partition" 500); and
state hydration for reconnecting clients. 93 tests pass.

Risks: latency fairness, RLS exposure, copyrighted translations, `file:`-style deployment tracing
of the jsonb state store across multiple server instances.

References: `docs/PLAN.md` §5, `docs/MAP_SPIKE.md` (same verification discipline), ADR-0003, 0006,
0013, 0017.

---

## M4 — The Atlas (Phase 1d) ✅

**Status:** Done (2026-12-16) · **Depends on:** M1

Deliverables:
- `ArticleLayout`, `UnlockPanel`, `SourceNote`, `VerifiedBadge`, `RightsNote`
- First long-form articles, idea entries, Stoicism school article
- Concept graph (custom SVG) with filters, node detail, article links
- Geographic Map of Thought: themed country values, tooltips, Map / Concept Graph switch
- `docs/THIRD_PARTY_NOTICES.md` shipped with the build

Exit criteria:
- [x] Reader can browse an article, trace a concept, locate a thinker geographically and follow an
  unlock into play
- [x] Graph and geographic map render on server and hydrate cleanly
- [x] Notices file present in the build output (`prebuild` → `public/THIRD_PARTY_NOTICES.md`)

Delivered: 5 new long-form articles (Heraclitus, The Arche, The Apeiron, Flux, Stoicism) across
three sections; a generic `/atlas/[section]/[slug]` route; real hybrid access via the client
`ScholarsNotes` component; concept graph with kind filters, node detail and article links; a
Map / Concept Graph view switch on both views; frontmatter-derived map values; and unlock grants
wired to King of Elements (5 blocks) and Politicizing Philosophizing (1 block).

**Verified:** 65 tests (10 suites), clean typecheck and build, HTTP 200 on all 15 routes including
`/THIRD_PARTY_NOTICES.md`. Locked state confirmed in article HTML.

Note: the map's legend and choropleth render client-side in `useEffect`, so the server HTML is an
empty div — expected per `docs/MAP_SPIKE.md`. A static-SVG first paint and the Asia/period presets
remain later work.

Risks: map anachronism, no point-marker API, graph scale, hybrid UX.

References: `docs/PLAN.md` §4, ADR-0007, 0008, 0009, 0011, 0013, 0015, 0016.

---

## M5 — The Collage Desk (Phase 1e) ✅

**Status:** Done (2026-12-16) · **Depends on:** M1

Deliverables:
- `lib/collage/` deck derivation, seeded shuffle, pure reducer, text/SVG export, versioned localStorage
- Canvas with drag and keyboard placement, reading-order line, save and export
- Designed overlay states: filter sheet, export preview (Image/Text), saved preview, card inspection,
  delete confirmation, empty desk, "Copied!" toast, undo/clear

Exit criteria:
- [x] Player can draw five cards, arrange a thought, save locally and export it
- [x] No network calls (0 `fetch` in the client component), no scoring, no timer
- [x] No `restricted` card enters the deck (`CollageCardSchema` + integrity tests)
- [x] Every drag action has a keyboard equivalent; assembled line exposed as an ordered list
- [x] Deck derived from the verified library: 4 kinds, all with `sourceRef`/`reviewedAt`/`rightsStatus`
      and source chips linking to atlas articles

**Verified:** 106 tests (15 suites), clean typecheck and build, `/collage` returns 200 with the
canvas, empty state and deck count; 13 new collage tests.

Risks: localStorage loss, uneven decks across eras.

References: `docs/PLAN.md` §11, ADR-0012, 0013, 0014.

---

## M6 — Phase 1 release gate ✅

**Status:** Done (2026-12-16) · **Depends on:** M2, M3, M4, M5

Deliverables:
- Cross-surface navigation, mobile variants, accessibility pass, reduced motion
- Full test suite green: engine, content, rights, registry, graph, unlocks, matching, realtime,
  collage, components
- Manual E2E checks recorded

Exit criteria:
- [x] All four surfaces usable end to end on desktop and mobile (18 routes return 200; responsive
  Tailwind layouts; mobile screens designed and documented in `DESIGN.md`)
- [x] `npm test` green (109 tests, 16 suites) and manual E2E checklist recorded below
- [x] ADR-0012 / ADR-0013 / ADR-0015 gates enforced in CI
  (`npm run verify:content` in `.github/workflows/ci.yml`)
- [x] Notices shipped (`prebuild` → `public/THIRD_PARTY_NOTICES.md`); no `restricted` content in any
  game pool (integrity tests)

Post-gate UI/UX redesign (owner feedback, 2026-12-16): mobile-first shell with a bottom navigation
bar, redesigned hub / campaign / quiz / atlas index / article layout, a rebuilt concept graph
(custom SVG + deterministic force layout, ADR-0018 superseding the React Flow renderer choice), and
a map that zooms to countries with actual entries. New `tests/graph-layout.test.ts`. 115 tests.

Post-gate polish pass 2: per-scenario stars on library cards (`ScenarioStars`), client-side atlas
search with an empty state (`AtlasIndex`), a round-by-round review on the quiz summary, a styled 404
page, a clear-selection control and empty-filter state in the concept graph, and a recoverable
error state in Verse Relay rooms.

Round Variety Pack: clue-ladder rounds (staged clues revealed every 5s with a bonus for
guessing early, `LADDER_BONUS_PER_CLUE`) and spot-the-fake rounds (explicit `isFake` items mixed
into the pool, explanation on reveal), plus `lib/content/labels.ts` and new jsdom/unit tests.
127 tests.

Visual pass: three generated illustrations (a candlelit library hero, a gold emblem, an atlas
still life) shipped through `next/image`, plus a CSS motion layer (fade-up with staggered delays,
pop for earned stars, drifting emblem on the 404, growing quote rule, glow on the featured quote,
card lift on hover) in `app/globals.css`. All animations are disabled under
`prefers-reduced-motion`. Image optimization verified: 0.84 MB source → 100 KB at 1080w.

Post-gate polish pass 3 (mobile-first Stitch redesign implemented): home with hero search, Continue
card and Recently Played strip; library with filter chips and large scenario cards; quiz with
segmented round progress, hint chip, select-then-Lock-answer flow and sticky action bar; atlas with
section chips and `?q=` deep-linked search. The four `mobile-*-v2` Stitch screens are the design
reference. 115 tests, clean typecheck and build.

Release-gate work done:
- `.github/workflows/ci.yml` (vendored map build → `npm ci` → content gates → tests → typecheck →
  build → notices check → optional Supabase check with secrets)
- `npm run verify:content` script (5 gate suites, 49 tests)
- Accessibility: `role="dialog"`/`aria-modal`/`aria-label` on all five collage overlays, Escape-to-close,
  labelled icon buttons, real disabled button instead of an `aria-disabled` link, plus jsdom
  component tests for keyboard placement, add-to-line and dialog semantics
- Cross-surface links: article sidebar now links to collage and Verse Relay; home page links all
  surfaces

Manual E2E checklist:
- [x] All 18 routes HTTP 200 with the production server
- [x] Four Phase 1 scenarios completable (verified in the M2 pass)
- [x] Four-player relay match completes against live Supabase (`supabase:verify` 10/10)
- [x] `/collage` renders canvas, empty state, deck count; 0 `fetch` calls in the client component
- [x] `lang="en"` on `<html>`; `prefers-reduced-motion` rule present in `globals.css`
- [ ] Visual eyeball of four browser tabs (owner step)

Risks: integration surface area, content volume for Phase 1 quotes.

---

## M7 — Depth (Phase 2)

**Status:** In progress (2026-12-16) · **Depends on:** M6

Started: **Asian Thought is complete** — Indian Upanishads, Hundred Schools of Thought and
The Long Bridge are all playable, each with eight verified quotes (Uddalaka Aruni, Yajnavalkya,
Kanada, Gautama Buddha, Nagarjuna, Adi Shankara; Confucius, Mozi, Mencius, Li Kui, Laozi;
Zarathustra, Hypatia, Al-Farabi, Avicenna), all with translation/oral-canon/reported caveats and
public-domain sources. A `content/works.ts` entity model was added so Huangdi Neijing is
represented as a text, not a person. 120 tests, typecheck and build clean.

Continued (2026-12-17): **The Morning of Night** (Dark Ages, Bright Thought) is playable with eight
verified translated lines from Boethius, Pseudo-Dionysius, John Scotus Eriugena and Alcuin, plus
person records for the full approved roster. ADR-0019 (cross-era distractor difficulty), ADR-0020
(unscored finale puzzles) and ADR-0021 (picture-card and title rewards) landed with it; every
implemented scenario now has a finale and a reward card. 162 tests, typecheck and build clean.

**Christian Philosophers** (2026-12-17) is now playable too: eight verified translated lines from
Anselm, Abelard, Hildegard of Bingen, Bonaventure, Aquinas, Duns Scotus, Ockham and Eckhart, one
per approved roster member, each checked against its work and chapter. Nine scenarios are
implemented across the campaign.

**Laic Europe** (2026-12-17) followed: eight translated lines from Adelard of Bath, Bernard of
Chartres (reported by John of Salisbury), John of Salisbury, Dante (three), Marsilius of Padua and
William of Conches, with person records for the full roster. "Laic" is documented as secular
learning and institutions, not clerical status.

**No Europe** (2026-12-17) completed the Dark Ages campaign: eight lines from Al-Ghazali,
Averroes, Maimonides, Judah Halevi, Zhu Xi, Dogen, Ibn Khaldun (an explicit paraphrase) and
Ramanuja, with person records for the full ten-member roster.

**The Humanists** (2026-12-17) opened Renaissance & Reformation: eight lines from Ficino, Pico
della Mirandola, Erasmus, Thomas More (reported last words), Vives and Montaigne, covering every
roster member. An `early-modern` era id was added so Renaissance content is not labelled medieval
or Enlightenment.

**The New Heavens** (2026-12-17) followed: eight lines from Copernicus, Giordano Bruno (two),
Kepler (two) and Galileo (three, including the reported "Eppur si muove"), with person records for
all seven roster members. Thirteen scenarios are implemented.

Also 2026-12-17: Verse Relay was replaced by a turn-based next-verse game (ADR-0023) using the
solo five-card format, with steals on a miss and the most fitted verses winning. Onboarding,
50/50 plus real hints, finale rewards and the paper-space theme landed in the same stretch.

**Faith, Power & the City** (2026-12-17) completed Renaissance & Reformation: eight translated
lines from Machiavelli (two), Luther (two, one reported), Calvin (two), Bodin and Grotius, with
person records for all six roster members.

**The Rationalists** (2026-12-17) opened Enlightenment Salon: eight translated lines from
Descartes (two), Spinoza (two), Leibniz (two), Malebranche and Wolff, with person records for the
whole roster.

**The Empiricists** (2026-12-17) followed: eight lines from Bacon (two), Locke (two), Berkeley,
Hume (two) and Reid, with person records for all five.

**The Salon** (2026-12-17) added Voltaire (two), Rousseau (two), Montesquieu, Diderot, Condorcet
and Wollstonecraft, with person records for the whole roster.

**The Critical Turn** (2026-12-17) completed Enlightenment Salon: eight lines from Kant (three),
Hamann, Herder, Mendelssohn, Lessing and Fichte, with person records for all six.

**German Idealism & Its Shadow** (2026-12-17) opened The Long 19th Century: eight lines from
Hegel (two), Fichte, Schelling, Schopenhauer, Feuerbach and Kierkegaard (two), with person
records for the whole roster.

**Masters of Suspicion** (2026-12-17) followed: eight lines from Marx (two), Engels, Nietzsche
(two), Stirner, Proudhon and Bakunin, with person records for all seven.

**Useful Minds** (2026-12-17) completed The Long 19th Century: eight lines from Bentham, Mill
(two), Comte, Spencer, Peirce, William James and Dewey, one for every roster member.

**The Linguistic Turn** (2026-12-17) opened The 20th Century: eight lines from Frege, Russell,
Wittgenstein (two), Carnap, Quine, Austin and Kripke, with person records for all seven.
Twenty-two scenarios are implemented.

Deliverables:
- Auth, cloud progress, friend leaderboards, daily challenge, full a11y audit
- Asian Thought (3 scenarios), Dark Ages Bright Thought (4), Renaissance & Reformation (3),
  Enlightenment Salon (4), The Long 19th Century (3)
- ~15 + ~32 new articles, work nodes, graph edges, Asia and period-scoped map presets
- Campaign set #3 registered in the registry

Exit criteria:
- [ ] 70+ long-form articles, 150+ verified quotes, 20+ passages
- [ ] First 18 scenarios playable
- [ ] Full a11y pass
- [ ] Each campaign added as registry data with no engine changes

Risks: content authoring volume, modern copyright, graph scale.

References: `docs/PLAN.md` §3.5–3.9, §9 Phase 2.

---

## M8 — Full catalogue (Phase 3)

**Status:** In progress · **Depends on:** M7

Deliverables:
- The 20th Century (4), Contemporary & Global (4), Women in the Library (3), Philosophy in
  Literature (3), Ways of Knowing (3)
- ~130 remaining articles, general period slider, all campaign map presets
- Power-ups, achievements, shelf customization, sound, multilingual packs, content tool,
  eight-player rooms, Quote Duel / Two Truths modes

Exit criteria:
- [x] All 38 scenarios playable
- [ ] Concept graph and geographic map cover the full chronological and global range
- [ ] ADR-0013 rights clearance applied to every modern item
- [ ] Content editor usable by a non-developer

Risks: rights clearance scale, graph and map performance, moderation if sharing is added.

2026-12-21: all 38 scenarios are implemented. Each has an eight-quote verified pool, roster
records, a finale and a reward card; 261 tests pass. The atlas adds 55 long-form articles for the
new figures, and each newly implemented scenario grants its roster's articles as unlock targets.

---

## How to update this file

1. Change the status in the summary table and the milestone section.
2. Check off exit criteria only when verified (test run or manual check).
3. Add a short dated note under the milestone for anything surprising.
4. If scope changes materially, write an ADR first and update `docs/PLAN.md` and `.stitch/SITE.md`.
5. Keep `plan.md` build order and `docs/PLAN.md` §9 in sync with this file.
