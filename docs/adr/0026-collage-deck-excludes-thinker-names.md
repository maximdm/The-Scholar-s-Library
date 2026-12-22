# ADR-0026: Exclude thinker-name cards from the Collage Desk deck

**Status:** Accepted
**Date:** 2026-12-22
**Deciders:** Owner (request), implementing agent

## Context

ADR-0014 defined the Collage Desk deck as including **thinker names** alongside idea names, terms,
verse lines, connectors and short cleared quote fragments. Two facts changed with the growing
library:

1. Person records grew to ~300 entries, so thinker-name cards approached a third of the deck and
   dominated the five-card draw.
2. Compositionally, a bare name ("Heraclitus") is a label rather than a line: it names rather than
   says, and average hands became bibliographies instead of thoughts. The owner observed this and
   requested exclusion.

Every fragment card already carries its thinker as back-side attribution and in the sources panel,
so removing name cards loses no attribution. The owner was offered keep-but-exclude-from-draw as
an alternative and chose full removal.

## Decision

`deriveCollageDeck()` no longer produces `kind: "thinker"` cards. The deck consists of idea,
school and work cards, word (tag) cards, verified quote fragments, public-domain verse lines and
the fixed connectors. This supersedes only the deck-composition clause of ADR-0014 (as ADR-0024
superseded its card-model clause); every other boundary of the Desk (no scoring, no timer, local
save and export only, no blank cards, no doodling) is unchanged.

## Consequences

**Good**
- Average hands are compositionally dense: every drawn card is language.
- The deck shrinks by roughly a third, easing render cost in slow environments.
- The kind filter sheet drops from seven to six kinds with no code change (it derives from the deck).

**Bad**
- Name-token collages ("Nietzsche / and / the abyss") are no longer possible.
- Previously saved local collages may reference thinker ids that no longer resolve; the desk
  already renders unknown ids as raw text and skips them on the canvas, so saves do not crash,
  but restored old works will show degraded labels instead of names.

## Implementation notes

- `lib/collage/deck.ts`: the people loop was removed; `people` remains imported for fragment
  attribution. `KIND_ORDER` in `shuffle.ts` is untouched: `filterOptions` filters it by presence.
- `CollageCardSchema` keeps the `thinker` kind so old stored data still parses.
- Tests updated: the deck kinds set and `filterOptions` count (7 → 6) in `tests/collage.test.ts`;
  the deck-browser pin test now pins a fragment in `tests/collage-a11y.test.tsx`.
- README and `docs/PLAN.md` deck descriptions updated to match.

## Related decisions

- Supersedes the deck-composition clause of [ADR-0014](0014-collage-desk.md); extends
  [ADR-0024](0024-collage-card-model-and-browser.md); rights boundaries still governed by
  [ADR-0013](0013-modern-rights-policy.md).
