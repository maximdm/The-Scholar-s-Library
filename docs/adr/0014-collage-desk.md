# ADR-0014: Add The Collage Desk as a local-only creative mode

**Status:** Accepted
**Date:** 2026-12-16
**Deciders:** Project owner

## Context

The owner asked for a "free collage version": a playful, non-competitive mode where players draw
random cards on screen and assemble their own philosophical thought or poem. This is a **fourth
surface** alongside the campaign, the atlas and Verse Relay, and it deliberately has no quiz
mechanics.

Confirmed decisions:

- **Deal cards from a shuffled deck** (not freehand drawing or doodling).
- **Card text comes from the verified content library** — thinker names, idea names, terms and short
  quote fragments — each with a small source chip.
- **Local save + export only** for Phase 1; no account, no server writes, no sharing.

The existing content rules apply: ADR-0012 (caveats, verified flags, one article per entity) and
ADR-0013 (`rightsStatus`; relay passages restricted to cleared texts). Since collage cards are
drawn from the same pool, a restricted modern line must never appear on a card.

## Considered Options

- **Client-only local mode** — a `use client` canvas with a deterministic shuffled deck, drag/arrange,
  `localStorage` persistence and text/image export. No new backend.
- **Server-backed gallery** — saved collages in Supabase with share links; needs auth, storage and
  moderation for user-generated compositions.
- **Collaborative multiplayer canvas** — four players adding cards in real time; large scope.
- **Free-text / freehand cards** — rejected by the owner for this version.

## Decision

Implement **The Collage Desk** as a **client-only, unscored, untimed creative mode**:

1. **Deck built at build time** from the typed content library: thinker names, idea names, school
   names, terms, and short cleared quote fragments. Each card carries `cardId`, `text`, `kind`
   (`thinker` | `idea` | `word` | `fragment`), `sourceRef` (slug of the originating article or
   work), and the inherited `rightsStatus` and `caveat` where relevant.
2. **Rights gate:** only `public-domain`, `cleared` or `excerpt-with-citation` fragments may become
   cards; `restricted` items are excluded by the content-integrity test. Source chips link to the
   atlas article.
3. **Shuffle with a seeded PRNG** so deck order is reproducible in tests, with a fresh seed per
   "Shuffle deck". Filters for era, school and card kind apply before dealing.
4. **No game mechanics:** no timer, score, streak, hints, stars or unlock grants. The HUD shows a
   quiet "No timer. No score." label so the mode reads as a break from the quizzes.
5. **Arrangement:** drag (pointer) and keyboard placement of cards on a canvas; optional thin
   connecting lines between cards. Reading order of placed cards forms "Your line so far", which can
   be reordered or have slots removed.
6. **Persistence:** versioned `localStorage` key holding saved collages (title, card ids and
   positions, assembled line, created date). No Supabase tables, no auth, no network calls.
7. **Export:** plain text / Markdown of the assembled line with source list, and an image export
   (SVG or canvas raster) of the arrangement. Copy-to-clipboard for the line.
8. **Accessibility:** every drag action has a keyboard equivalent, the assembled line is exposed as
   an ordered list to screen readers, and reduced-motion disables card-deal animation.

## Consequences

**Good**

- A low-pressure creative counterweight to the competitive modes; strong replay value from the
  combinatorial deck.
- Reuses the existing content library, so the mode improves automatically as new campaigns land.
- No new infrastructure, auth, moderation or storage costs.
- Wrong-answer-free mode is welcoming for casual visitors and classroom use.

**Bad**

- Collages are lost if browser storage is cleared and cannot be shared or synced across devices.
- A user-generated composition surface (even local) will eventually raise requests for sharing,
  which needs moderation design.
- Card text is limited to cleared fragments, so some eras are richer than others; modern philosophy
  cards may be mostly names and idea terms rather than quotable lines.

**Risks & mitigations**

- *Rights leakage:* the integrity test asserts no `restricted` card is in the deck; export includes
  the source list so provenance travels with the composition.
- *Storage loss:* export is prominent in the UI; saving shows a clear "saved in this browser" note.
- *Deck boredom:* seed, era/school/kind filters and "Draw five" keep hands varied.

## Implementation notes

- Route `app/collage/page.tsx`; component `components/collage/CollageDesk.tsx` (client).
- `lib/collage/deck.ts` (build-time card derivation), `lib/collage/shuffle.ts` (seeded PRNG),
  `lib/collage/export.ts` (text + SVG), `lib/collage/storage.ts` (versioned localStorage).
- Screens: `collage-desk`, `collage-draw`, `collage-finished`, `collage-mobile`.
- Add `CollageCard`, `Collage` and `CollageDeck` types to the content model (PLAN §6).
- Deferred: share links, account sync, collaborative canvas, freehand doodling, blank/writeable
  cards, and user-submitted card packs.

## Related decisions

- ADR-0001 (client component boundary), ADR-0004 (typed content datasets), ADR-0006 (engine stays
  separate — collage does **not** use the game engine), ADR-0012 (accuracy), ADR-0013 (rights).
