# Agent Guidance

Conventions for AI coding agents working in **The Scholar's Library**. Read this before changing
anything. It encodes the decisions made during the planning phase so future work stays consistent
without re-litigating them.

## Authority order

When documents disagree, higher wins:

1. `.stitch/SITE.md` — constitution and confirmed owner decisions
2. `DESIGN.md` — visual source of truth
3. `docs/adr/` — binding technical decisions
4. `docs/PLAN.md` — exhaustive product/content/delivery spec
5. `plan.md`, `milestones.md`, `README.md` — execution and tracking
6. `.stitch/metadata.json`, `.stitch/designs/README.md` — generated screen inventory

**Never edit an accepted ADR.** Write a new ADR that supersedes it and update `docs/adr/README.md`.

## Repository map

Current layout (Phase 1a vertical slice implemented):

```
.stitch/SITE.md, metadata.json, designs/README.md
.agents/skills/          # bundled Stitch skill definitions (see skills-lock.json)
DESIGN.md
docs/PLAN.md, docs/adr/, docs/THIRD_PARTY_NOTICES.md, docs/MAP_SPIKE.md
plan.md, agents.md, milestones.md, README.md
app/                     # layout, hub, campaign/[scenario], atlas/thinkers/[slug], mind-map, map
components/game/, components/atlas/, components/mdx/, components/shell/
content/                 # people.ts, quotes/, thoughts/{thinkers,ideas,schools}/*.mdx
lib/campaign/, lib/content/, lib/game/, lib/graph/, lib/progress/, lib/design/
components/campaign/     # ProgressSummary
components/relay/        # RelayLanding, RelayRoom
components/collage/      # CollageDesk
app/collage/             # server-derived deck + client-only desk
lib/collage/             # deck, shuffle, state, storage, export
app/api/rooms/           # authoritative Route Handlers
app/multiplayer/         # relay lobby and room pages
lib/realtime/            # contract, reducer, broadcast, useRelay
lib/relay/               # engine, store, identity
lib/supabase/            # public config + server client
content/passages/        # public-domain verse packs
supabase/migrations/     # 0001_verse_relay.sql
tests/                   # Vitest suites
scripts/                 # sync-notices.mjs (runs on prebuild)
public/                  # THIRD_PARTY_NOTICES.md (generated copy)
public/images/           # generated illustrations: hero-library, emblem, atlas-book (jpg)
vendor/world-map/        # vendored @world-map/core, built locally
```

Not yet present (later phases): `lib/unlock/`. See `docs/PLAN.md` §3 and §9.

The Collage Desk (ADR-0014) derives its deck server-side in `app/collage/page.tsx` and passes it to
a client-only component — **no `fetch` calls, no scoring, no timer, no account**. All card content
passes `CollageCardSchema` (`sourceRef`, `reviewedAt`, `rightsStatus`, caveat for flagged lines).
Keyboard: arrow keys move the selected card, Enter adds to the line, Delete removes it.

Supabase CLI is pinned at `3.6.0` (v3, local-by-default). The owner is logged in and the project
is linked. Use `npm run supabase:push` (`supabase db push --remote --yes`) for migrations; never
guess CLI commands — check `--help`. `npm run supabase:check` validates config/RLS, and
`npm run supabase:verify` runs the live 4-player verification (needs `npm start` running).
`npx supabase login` must be run by the human.

Verse Relay: apply `supabase/migrations/0001_verse_relay.sql`,
`0002_relay_realtime_membership.sql` and `0003_round_feedback.sql` (in order) — 0002 supplies the
`relay_room_members` bridge that Phase 1 Route Handlers write, since they never populate the
normalised `rooms`/`room_players` tables; 0003 adds the server-only `round_feedback` table for the
reveal's fairness votes. `lib/realtime/broadcast.ts` is best-effort (never fail a command on delivery errors) and
`lib/realtime/hydrate.ts` rebuilds events from `relay_room_state` for reconnects.

`lib/realtime/contract.ts` is the single command/event schema (ADR-0017). All state
changes go through `applyCommand` in `lib/relay/engine.ts` and the single
`POST /api/rooms/[code]/actions` handler; the browser only renders events via
`lib/realtime/reducer.ts`. Never add a score, timestamp or correctness flag to a command. The
SQL migration and provisioning steps are in `supabase/migrations/` and `docs/SUPABASE_SETUP.md`;
without env vars the app uses the in-memory store plus polling fallback.

Article routes are the single dynamic `app/atlas/[section]/[slug]/page.tsx`; sections are
`thinkers`, `ideas`, `schools`, `works` (see `SECTIONS` in `lib/content/loader.ts`). Deep notes
inside MDX use `<ScholarsNotes blockId="…" scenario="…">`, which gates on the progress record's
`unlockedDeepBlocks`. Country values on the map are derived by `lib/graph/map-data.ts`.

## Non-negotiable rules

**Product**
- Name is **The Scholar's Library**. Verse Relay rooms are **4 players** in Phase 1.
- Four surfaces: campaign, atlas, Verse Relay, The Collage Desk. Access is **hybrid** — open
  summaries, gameplay-unlocked deep notes and quote sets.
- Collage is **unscored, untimed, client-only**: shuffled deck from the verified library, local
  save + export only. No account, no server writes, no sharing, no doodling, no blank cards.

**Design**
- Tokens come from `DESIGN.md`; do not hardcode hex values in components.
- Stitch generation prompts describe **layout, content and structure only** — never colors, fonts,
  palette or roundness values. Those come from the project-level design system.
- Stitch design system asset: `assets/4042012179345998052`; project id `17319456948723284114`.
- All 38 scenarios reuse one mission-round pattern; all 12 campaign hubs reuse one expanded-card
  layout. Only content and chips change.

**Content (ADR-0012, ADR-0013)**
- Every translated, paraphrased, pseudonymous, oral-canon or reported line carries a non-empty
  `caveat` and `verified: true`, **plus `sourceRef` and `reviewedAt`** (ADR-0015). `verified` is a
  literal `true` in the Zod schema; a flagged line without a caveat fails `QuoteSchema.parse`.
- Fabricated lines are `isFake: true`, live only in `spot-the-fake` pools, and never enter article
  quote sets.
- Transliteration variants live in `aliases` (e.g. Kanada / Konada / Kaṇāda).
- **One article per entity**, keyed by `slug`. Cross-campaign reuse adds graph edges and distractor
  references — never duplicate articles.
- Every modern item carries `rightsStatus` (`public-domain` | `cleared` |
  `excerpt-with-citation` | `restricted`). Verse Relay passage packs and collage decks accept only
  cleared texts. `restricted` items are excluded from all game pools. **When uncertain, exclude.**
- `country` (ISO2), `region` and `periodStart`/`periodEnd` are orientation metadata, not historical
  claims. Geographic views carry the "modern borders for orientation only" caption.
- "Laic" means secular subjects and institutions, not clerical status. "Dark Ages" is disclosed as
  a contested label. Both are stated in mission notes.
- Article quote cards show a Source note panel and a Verified attribution badge; the Source note
  also shows rights status for modern works.

**Architecture**
- Campaigns and scenarios are **data** in `lib/campaign/registry.ts` (ADR-0010). Adding one must not
  require engine or page-code changes. Scenario ids are stable kebab-case slugs used in URLs and
  unlock records.
- `lib/game/` is pure and UI-agnostic (ADR-0006). Reducers are idempotent and carry `roundId`.
  The Collage Desk does **not** use this engine.
- MDX articles use Zod-validated frontmatter (ADR-0007); graph nodes/edges are derived from it
  (ADR-0008). Do not maintain a separate hand-written node list.
- Supabase score writes go through a server path; clients never self-grant. Load the
  **Supabase Postgres best-practices skill before writing any SQL** (schema, indexes, RLS).
- `@world-map/core` is not on npm: vendor it into `vendor/world-map`, build locally, pin the commit,
  and keep `docs/THIRD_PARTY_NOTICES.md` in the shipped build (ADR-0011). Pinned commit
  `3eb4e8454de012664a52cf5deba6bc5c66ffaa72`; verdict **GO-WITH-CAVEATS** in `docs/MAP_SPIKE.md`.
- Progress uses the fixed versioned `ProgressRecord` in `lib/progress/` (ADR-0016). Guest →
  account migration is `mergeProgress`; never reshape ad hoc or invent a second progress store.

## Workflows

### Add a campaign or scenario
Follow `docs/PLAN.md` §2 / §3.7: registry entry → verified quote pool → unlock grants → articles →
graph edges → map preset → integrity tests. Rosters supplied by the owner are **approved**; treat
names as fixed unless told otherwise. Do not pre-build speculative campaigns.

### Generate or export Stitch screens
- V1 API: `generate_screen_from_text` with `designSystem: "assets/4042012179345998052"` and
  `deviceType` (DESKTOP / MOBILE). Never include theme tokens in the prompt.
- Record each screen in `.stitch/metadata.json` with `stitchScreen`, `htmlFile`,
  `screenshotFile`, `deviceType`, `status`; update `.stitch/designs/README.md`.
- Export assets with `download_file` into `.stitch/designs/<slug>.html` / `.png`, validate against
  `DESIGN.md`, then move approved assets to the app's `public/`.
- **`edit_screens` can report success without persisting.** Always verify the HTML changed (compare
  a hash before/after), retry once, then fall back to generating a refined replacement screen.
- Surface Stitch's `outputComponents` text and suggestions to the user; log unactioned suggestions
  in `metadata.json` `pendingScreens`.

### Write an ADR
Use `docs/adr/README.md` as the index and the lightweight format: Status, Date, Deciders, Context,
Decision, Consequences (Good / Bad), Implementation notes, Related decisions. Add the index row.

### Content authoring
Frontmatter fields: `slug`, `kind`, `title`, `summary`, `era`, `campaignId?`, `region?`, `place?`,
`country?`, `school?`, `tags`, `aliases?`, `related`, `deepUnlockedBy`, `verified`, `sourceRef`,
`reviewedAt`, `rightsStatus`. Only approved MDX components (`PullQuote`, `DefinitionCard`,
`UnlockPanel`, `SeeAlso`, `SourceNote`, `VerifiedBadge`, `RightsNote`, `ScholarsNotes`) may be
imported.

**`next-mdx-remote` 6 (RCE-hardened) restricts JS-expression attributes.** Use plain string
attributes, e.g. `<SeeAlso slugs="the-arche, flux" />` — never `slugs={[...]}`, which renders with
undefined props. See `docs/DEPENDENCY_NOTES.md`.

### Tests
Vitest, node environment by default, jsdom for components. Required suites: engine, content
integrity, rights, registry, graph, unlocks, matching, realtime reducer, collage, components.
Run `npm test` before any milestone is marked done.

## Naming and status conventions

- Kebab-case slugs everywhere; ISO2 upper-case for country codes.
- ADR statuses: Proposed · Accepted · Deprecated · Superseded · Rejected.
- Milestone statuses: Done · In progress · Blocked · Planned (see `milestones.md`).
- Screen statuses in metadata: `generated`, `preferred over <slug>`, `superseded by <slug>`.

## Dependencies

`next`, `next-mdx-remote`, `vitest`, `zod` and `@supabase/supabase-js` are **pinned** to exact
versions; `npm audit` currently reports 0 vulnerabilities. `allowScripts` in `package.json` approves
the two esbuild postinstall scripts. Do not downgrade these packages or reintroduce a caret range on
Supabase packages. Run `npm test && npm run typecheck && npm run build` after any dependency
change. Details: `docs/DEPENDENCY_NOTES.md`.

## Commands

```
npm install
npm run dev
npm test
npm run typecheck
npm run build
```

**Fresh-clone setup:** build the vendored map library **before** `npm install` at the root, because
every export target lives in `vendor/world-map/dist/` and `dist/` is gitignored upstream:

```
cd vendor/world-map
npm install
npm run build
```

The app depends on it via `"@world-map/core": "file:./vendor/world-map"`; `three` is present only
so the bundler can resolve the lazily-loaded globe chunk (ADR-0011 / `docs/MAP_SPIKE.md`).

## Do not

- Add scoring, timers, streaks, stars or unlocks to The Collage Desk.
- Duplicate an article for a thinker, idea, school or work that already has one.
- Put a restricted or uncleared modern line into a passage pack, quiz round or collage card.
- Hardcode scenario logic in a page component or the engine.
- Write Supabase SQL before loading the Postgres best-practices skill.
- Include colors, fonts or roundness values in a Stitch generation prompt.
- Change the product name, 4-player cap, hybrid access model or design system without an ADR.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
