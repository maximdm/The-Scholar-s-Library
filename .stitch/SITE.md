# SITE.md — Project Constitution

> Long-term memory for the Stitch Build Loop. Every design and code iteration must stay aligned
> with this file. Update it deliberately. Owner decisions are marked **CONFIRMED**.

## 1. Core Identity

- **Project Name:** The Scholar's Library — **CONFIRMED** (replaces "Guess the Quote" as the product title)
- **Stitch Project ID:** `17319456948723284114`
- **Mission:** A browser product that is both a playable philosophy game and a browsable atlas of
  thought. Players identify thinkers in scenario-based campaigns, race friends to complete famous
  verses in real time, and explore long-form articles and an interactive mind map of philosophers
  and ideas.
- **Target Audience:** Curious teens and adults, students, philosophy and literature enthusiasts,
  trivia players, classroom and book-club groups.
- **Voice:** Scholarly, playful, inviting, slightly theatrical. Never pedantic — a friendly
  librarian who knows the interesting bits and loves a good argument.
- **Platform:** Web first, desktop and mobile responsive.

### Confirmed product decisions

| Decision | Value |
| --- | --- |
| Verse Relay room size | **4 players** — **CONFIRMED** |
| Mind map | **Interactive, explorable graph** — **CONFIRMED** |
| Article depth | **Long-form articles** — **CONFIRMED** |
| Access model | **Hybrid**: short summaries open, deeper notes and quotes unlock through play — **CONFIRMED** |
| Future campaigns/scenarios | Supplied by the owner over time; must be data-driven, not hardcoded — **CONFIRMED** |
| Geographic map | Add a Map of Thought with **@world-map/core** (vendored, SVG) alongside the concept graph — **CONFIRMED**, ADR-0011 / ADR-0018 |
| Asian Thought | One campaign with 3 scenarios: Hundred Schools of Thought, Indian Upanishads, The Long Bridge — **CONFIRMED** (first owner-supplied content) |
| Dark Ages, Bright Thought | 500–1400 with 4 scenarios — The Morning of Night (500–900), Christian Philosophers, Laic Europe, No Europe (1000–1400). Rosters **APPROVED** — **CONFIRMED** |
| Accuracy notes | **Binding**: caveats, verified flags, aliases, one article per entity, orientation-only geography, contested-label disclosure, source criticism as play — **CONFIRMED**, ADR-0012 |
| Campaign set #3 | 8 campaigns / 27 scenarios approved: Renaissance & Reformation, Enlightenment Salon, The Long 19th Century, The 20th Century, Contemporary & Global, Women in the Library, Philosophy in Literature, Ways of Knowing — **CONFIRMED** |
| Women in the Library expansion | Two scenarios added by owner request (2026-12-22): **The Quiet Centuries** (Ban Zhao, Rabia of Basra, Heloise, Julian of Norwich, Teresa of Ávila, Elisabeth of Bohemia) and **The Emancipators** (Wollstonecraft, Fuller, Stanton, Truth, Goldman, Cooper, Lorde) — **CONFIRMED**, total scenarios now **40** |
| Modern works | Rights-clearance layer; relay passages restricted to cleared texts — **CONFIRMED**, ADR-0013 |
| The Collage Desk | Fourth surface: shuffled deck of verified-library cards, free arrangement into a thought/poem, local save + export, **no scoring or timer** — **CONFIRMED**, ADR-0014 |
| Visual direction | Aged-paper reading room as the single shipped theme (full replacement of the dark library); cards are paper strips with tape/torn edges, mobile-first — **CONFIRMED**, ADR-0022 |
| Speaker-round difficulty | **Shelf / Library / Wild**: wrong cards may come from any thinker; the correct answer stays the attributed thinker — **CONFIRMED**, ADR-0019 |
| Scenario finale | Every implemented scenario ends with a short **unscored** puzzle (sudoku, matchstick, lights-out) before the summary — **CONFIRMED**, ADR-0020 |
| Scenario rewards | Solving a finale grants a per-scenario **picture card + cosmetic title**; art is free stock or generated and rights-cleared — **CONFIRMED**, ADR-0021 |

## 2. Visual Language

- **Vibe (primary):** Aged-paper academia (ADR-0022) — a reading room in daylight, browned paper,
  sepia ink, antique gold seals.
- **Vibe (secondary):** Editorial/museum — considered typography, generous whitespace, exhibit-like
  framing of quotes and long-form reading.
- **Vibe (tertiary):** Tactile and cinematic — subtle grain, layered paper sheets, soft shadows, deliberate motion.
- **Direction:** Warm paper surfaces with sepia ink type and antique-gold accents. Quotes are
  artifacts mounted on paper strips; article text is a reading desk. Cards are paper strips with
  tape corners and a small deterministic tilt, mobile-first. Avoid generic "quiz app" brightness
  and neon gamification.
- **Motion:** Gentle entry fades, a pulsing timer ring, a restrained gold shimmer on unlock.
- **Full token spec:** `DESIGN.md` (source of truth for both Stitch prompts and app code).

## 3. Architecture & File Structure

### Stitch workspace (design phase)
```
.stitch/
  SITE.md
  metadata.json
  designs/                 # generated assets exported from Stitch
    README.md
    *.html / *.png         # exported in the implementation pass
  queue/                   # staging before validation
```
**Asset flow:** Stitch generates → `queue/` → validate against `DESIGN.md` → move approved assets
to `site/public/` (maps to Next.js `public/`).

### Target application (implementation phase)
```
app/
  page.tsx                              # central hub (game + atlas gateways)
  campaign/page.tsx                     # campaign/scenario index
  campaign/[scenario]/page.tsx          # scenario gameplay
  multiplayer/page.tsx                  # room lobby (4 players)
  multiplayer/[room]/page.tsx           # live Verse Relay round
  atlas/page.tsx                        # atlas index
  atlas/thinkers/[slug]/page.tsx        # long-form thinker article
  atlas/ideas/[slug]/page.tsx           # long-form idea article
  atlas/mind-map/page.tsx               # interactive concept graph (custom SVG)
  atlas/map/page.tsx                    # geographic Map of Thought (@world-map/core)
  leaderboard/page.tsx
components/
  game/                                 # QuoteCard, AnswerOption, TimerRing, ScoreHUD
  atlas/                                # ArticleLayout, GraphCanvas, NodeDetail, UnlockPanel, ThoughtMap
  shell/                                # AppHeader, global search, footer
vendor/world-map/                       # vendored @world-map/core source, built locally
docs/THIRD_PARTY_NOTICES.md             # MIT + Natural Earth + world-atlas + ODbL attributions
content/
  thoughts/thinkers/*.mdx               # long-form articles + frontmatter
  thoughts/ideas/*.mdx
  quotes/*.ts                           # typed quote / passage datasets
  campaigns/*.ts                        # scenario definitions supplied by owner
  graph/nodes.ts, graph/edges.ts        # derived from article frontmatter links
lib/
  campaign/registry.ts                  # data-driven campaign + scenario registry
  game/                                 # pure engine (rounds, scoring, matching)
  unlock/                               # hybrid access rules
  supabase/                             # clients + Realtime helpers
docs/adr/
```
- **Navigation:** Shared header — The Library, The Atlas, Verse Relay, Leaderboard, global search.
  Footer carries sources/public-domain notes.

## 4. Live Sitemap

All listed screens have been generated in Stitch (`[x]`); local HTML export is pending.

### Game
- [x] `index.html` — Central hub: game and atlas gateways
- [x] `campaign/index.html` — Campaign & scenario index
- [x] `campaign/king-of-elements.html` — Ancient Greece / philosophy round
- [x] `campaign/geometers-court.html` — Ancient Greece / maths round
- [x] `campaign/measure-of-the-world.html` — Ancient Greece / natural discovery round
- [x] `campaign/politicizing-philosophizing.html` — Rome / politics & philosophy round
- [x] `campaign/hundred-schools.html` — Asian Thought / Hundred Schools of Thought round
- [x] `campaign/upanishads.html` — Asian Thought / Indian Upanishads round
- [x] `campaign/long-bridge.html` — Asian Thought / The Long Bridge round
- [x] `campaign/asian-thought.html` — Asian Thought campaign hub
- [x] `campaign/morning-of-night.html` — The Morning of Night round (500–900)
- [x] `campaign/christian-philosophers.html` — Christian Philosophers round (1000–1400)
- [x] `campaign/laic-europe.html` — Laic Europe round (1000–1400)
- [x] `campaign/no-europe.html` — No Europe round (1000–1400)
- [x] `campaign/dark-ages.html` — Dark Ages, Bright Thought campaign hub
- [x] `campaign/spot-the-fake.html` — No Europe spot-the-fake round with source-criticism reveal
- [x] 27 scenario rounds + 8 campaign hubs for campaign set #3 (see `docs/PLAN.md` §3.9)
- [x] `collage/index.html` — The Collage Desk (desktop + dealt hand + finished composition + mobile)
- [x] Six collage follow-up states: saved preview, filter sheet, export preview, three cards placed,
  card reordering, empty desk
- [x] Eight more collage states: delete confirmation, Text export tab, card-inspection popover, and
  mobile saved/export modals, three-card, reordering and empty states
- [x] Seven final collage states: mobile delete/text-export/card-popover, empty saved list, "Copied!"
  confirmation, post-deletion empty state, mobile dealt hand
- [x] `multiplayer/index.html` — Verse Relay lobby (4 players)
- [x] `multiplayer/verse-relay.html` — Live next-verse round

### Atlas
- [x] `atlas/thinkers/pythagoras.html` — Long-form thinker article
- [x] `atlas/ideas/the-arche.html` — Long-form idea article
- [x] `atlas/ideas/the-apeiron.html` — Long-form idea article
- [x] `atlas/schools/stoicism.html` — Long-form school article
- [x] `atlas/thinkers/william-of-ockham.html` — Article with an expanded source-caveat note
- [x] `atlas/mind-map.html` — Interactive philosopher/idea concept graph
- [x] `atlas/map.html` — Geographic Map of Thought (desktop + mobile)
- [x] `atlas/map-asia.html` — Geographic Map of Thought, Asia & Indian subcontinent
- [x] `atlas/map-medieval.html` — Geographic Map of Thought, period-filtered 500–1400

### Generated states & variants (Stitch suggestion pass)
- [x] Daily challenge, unanswered / wrong / hint-revealed round states
- [x] End-of-scenario summary and mobile quiz round
- [x] Lobby with expanded chat, avatar picker modal, post-reveal relay state, mobile relay round
- [x] Heraclitus article, mobile idea article, refined hub / hub index / article / relay layouts
- [x] Mind map hover tooltip, Stoicism-selected and mobile states

- [x] Mobile lobby, daily challenge and summary; unlocked Scholar's notes state
- [x] The Apeiron idea article and a Stoicism school article
- [x] Mobile relay Chat-active tab; mobile mind map search overlay and filter sheet

### Target-only
- [ ] `leaderboard/index.html`
- [ ] `profile/index.html`
- [ ] Additional school articles (Phase 2)
- [ ] Mobile Quote Archive, mobile unlocked-article states, mind map empty-search state

## 5. The Roadmap (Backlog)

### High priority — Phase 1
- [x] Constitution, design system, 116 generated Stitch screens, 16 ADRs, 12 campaigns / 38 scenarios, four surfaces, expanded plan
- [x] Collect and lock owner decisions: name, 4 players, graph, long-form, hybrid access
- [x] Map the three new scenarios and the Roman campaign into the registry design
- [x] Scaffold Next.js + TS + Vitest + Tailwind; map `DESIGN.md` tokens into the app theme
- [x] Build the data-driven campaign/scenario registry (12 campaigns / 38 scenarios)
- [x] Define Zod content schemas; seed verified quotes for The King of Elements
- [x] Seed verified quote pools for the remaining three Phase 1 scenarios (32 lines, 11 person records)
- [x] Build and test the pure game engine
- [x] Implement all four Phase 1 scenarios end to end plus the `/campaign` hub
- [x] Implement the 4-player Verse Relay (typed contract, server authority, Realtime + polling
  fallback, lobby/round/results/rematch, migration and RLS)
- [ ] Provision the owner's live Supabase project and verify four real browsers
  (`docs/SUPABASE_SETUP.md`)
- [x] Author six long-form articles (2 thinkers, 3 ideas, 1 school) with MDX pipeline
- [x] Implement hybrid access via `ScholarsNotes` and wire unlock grants to scenarios
- [x] Build the interactive concept mind map with filters, node detail, article links and view switch
- [x] Vendor and build `@world-map/core`; ship a themed country-level geographic Map of Thought
  with frontmatter-derived values
- [x] Ship `docs/THIRD_PARTY_NOTICES.md` with the build via `prebuild`
- [x] Build The Collage Desk: seeded deck, drag/keyboard placement, reading-order line, local save and text/SVG export

### Medium priority — Phase 2
- [x] Asian Thought complete (2026-12-20): three playable scenarios, an article for every roster
  member and unlock grant, connected graph edges and the Asia map preset in the filter panel
- [ ] Implement Dark Ages, Bright Thought's four approved scenarios; author ~32 new thinker
  articles and work nodes; apply the binding accuracy rules; add the period-scoped map preset and
  cross-campaign edges
- [ ] Register campaign set #3 and implement Renaissance, Enlightenment Salon and the Long 19th
  Century first; apply ADR-0012 accuracy rules and ADR-0013 rights clearance
- [ ] Integrate the additional campaigns and scenarios the owner supplies
- [ ] Expand the atlas: more long-form articles, schools, works, timelines
- [x] Optional email magic-link auth and cloud progress sync (migration `0005_player_progress.sql`;
  apply with `npm run supabase:push`); friend leaderboards remain open
- [x] Daily challenge (seeded five rounds, streak earned by finishing), more question kinds
  (source-check, chronology), mobile variants; formal accessibility audit still open

### Low priority — Phase 3
- [ ] Finish campaign set #3: 20th Century, Contemporary & Global and the three thematic campaigns;
  ~130 more articles, general period slider and all campaign map presets
- [ ] Power-ups, achievements, shelf customization, sound, richer animation
- [ ] Multilingual content packs and a non-developer content authoring tool
- [ ] Additional relay modes already teased in the lobby (Quote Duel, Two Truths)

## 6. Creative Freedom Guidelines

**Safe to invent:** additional missions within a supplied campaign, decorative art, UI copy, scoring
formulas, hint mechanics, graph edge labels, article section structure within the agreed template,
and additional historically relevant figures explicitly marked as suggestions.

**Must remain fixed:** the product name The Scholar's Library; 4-player rooms in Phase 1; long-form
articles; an interactive mind map; hybrid access; historically accurate attribution with caveats;
the owner's approved rosters; data-driven campaign registration so new scenarios need no engine
rewrite; English content for Phase 1.

**Binding accuracy rules (ADR-0012, PLAN §3.8):** every translated, paraphrased, pseudonymous or
reported line carries a `caveat` and `verified: true`; fakes are `isFake: true` and appear only in
`spot-the-fake` pools; transliteration variants live in `aliases`; one article per entity keyed by
slug; `country`/`region`/period fields are orientation metadata only; "laic" means secular subjects
and institutions, not clerical status; "Dark Ages" is disclosed as a contested label; article quote
cards show a Source note panel and a Verified attribution badge. Cross-campaign reuse adds graph
edges, never duplicate articles.

**Binding rights rules (ADR-0013):** every modern item carries `rightsStatus`; Verse Relay passage
packs accept only `public-domain` or `cleared` texts; copyrighted translations of public-domain
originals are not eligible; modern quiz rounds use short cited lines or non-quoting question kinds;
`restricted` items are excluded from game pools; when uncertain, exclude.

**Collage boundaries (ADR-0014):** shuffled deck only (no doodling or blank cards); card text from the
verified content library with source chips; local save + export only; no timer, score, streak, stars,
unlock grants, account, server writes or sharing.

**Owner-supplied content:** the owner will send further campaigns and scenarios. Treat each as a
first-class registry entry with its own roster, quote set, and unlock rules.

## 7. Success Criteria & Non-Goals

- **Success:** four playable scenarios, a 4-player synchronized relay room, a browsable atlas with
  long-form articles, an explorable mind map, hybrid unlocks working, and green Vitest coverage.
- **Non-goals for Phase 1:** payments, native apps, user-generated articles, moderation, i18n,
  school/work articles, and the additional campaigns the owner has not yet supplied.
