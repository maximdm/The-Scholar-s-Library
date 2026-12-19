# ADR-0024: Extend the Collage Desk card model and add a pinned deck browser

**Status:** Accepted
**Date:** 2026-12-19
**Deciders:** Project owner

## Context

ADR-0014 fixed the Collage Desk as a client-only, unscored, untimed creative mode with four card
kinds (`thinker` | `idea` | `word` | `fragment`) and a shuffled deal. The owner wants the desk to be
more fun, more useful and more educative at once: cards that explain themselves, a way to find a
specific card for a lesson, and small rituals that do not add scoring or sharing.

## Decision

Supersede the card-model and interaction details of ADR-0014 as follows:

1. **Card kinds are extended** to `school`, `work` and `connector` alongside the original four.
   School and work articles now produce their own cards (previously schools were labelled "idea"
   and works contributed only tags). Connector cards are a fixed editorial set of conjunctions and
   punctuation, never free text.
2. **Cards carry optional flip-side fields** `detail` and `attribution`, derived server-side from
   the content library, so the back of a card can show dates, summaries, authors and work titles.
3. **A deck browser may pin cards into the hand.** It lists the derived deck with search and kind
   filters; pinning draws a specific card from the remaining deck (`DRAW_CARD`), preserving the
   shuffled-deal model rather than allowing free text or arbitrary card creation.
4. **The desk keeps a local working draft** in versioned `localStorage`, separate from saved
   collages, and supports redo as well as undo.
5. **A daily desk** is seeded deterministically from the local date with a rotating theme. It is a
   ritual, not a challenge: no score, streak or reward is attached.
6. **Backups are local JSON files** exported and imported by the user; there is still no account,
   server write or sharing.

Everything remains local-only and unscored: no timer, score, streak, stars, unlock grants, server
writes, share links or free-text cards.

## Consequences

**Good**

- More card types and flip context make each draw teach something about its source.
- The browser makes the desk usable for directed tasks ("a collage about Stoicism") without
  abandoning the curated deck.
- Draft autosave and JSON backup reduce the loss risk that ADR-0014 already flagged.

**Bad**

- The deck and its schema grow; the kind enum is now part of the content contract and must be kept
  in sync with filter chips and tests.
- Pinning and browsing add UI surface to a mode that was deliberately minimal.

## Implementation notes

- `lib/content/schema.ts` (`CollageCardSchema`), `lib/collage/deck.ts` (kinds, connectors, lore),
  `lib/collage/state.ts` (redo, tidy), `lib/collage/storage.ts` (draft, rename, backup),
  `lib/collage/arrange.ts`, `lib/collage/daily.ts`, `lib/collage/sound.ts`,
  `components/collage/CollageDesk.tsx`.

## Related decisions

- ADR-0014 (superseded in part by this record), ADR-0012 (verified attribution), ADR-0013 (rights).
