# ADR-0022: Replace the dark library with an aged-paper space

**Status:** Accepted
**Date:** 2026-12-17
**Deciders:** Project owner

## Context

The design system (ADR-0005, `DESIGN.md`) is dark academia: near-black warm surfaces,
parchment-toned type and an antique-gold accent. The owner has asked for a full replacement,
mobile-first, in which the app reads as a paper space browned from age and cards read as
horizontal paper strips with tape and torn edges.

`AGENTS.md` requires an ADR before changing the design system. The Tailwind palette is named
after materials (`ink`, `parchment`, `desk`, `wood`), so inverting its values preserves every
component's class names but makes those names counter-intuitive. A semantic-token migration is
separate work and is not attempted here.

## Decision

1. Paper becomes the single shipped theme, not a toggle. The dark library is retired.
2. The existing token names are kept and their values are remapped to the paper palette in
   `tailwind.config.ts` and `DESIGN.md` §2. Components keep using the same class names; there is
   no mass rewrite.
3. `.card` becomes a paper strip: warm paper surface, hairline border, two tape corners and a
   small deterministic tilt varied by sibling position, with a soft shadow. A `.paper-torn`
   utility provides the torn-edge variant. Reward cards become horizontal slips and the Cabinet
   becomes a single-column list.
4. The tilt uses `transform: rotate()`. Entry and hover motion use the individual `translate`
   property so animation composes with the tilt instead of overwriting it. The tilt stays at or
   below 0.65° so it cannot cause mobile horizontal scrolling; the page also clips overflow.
5. Mobile-first: existing responsive layouts are kept. Tape sits inside the card's horizontal
   bounds, and no interaction depends on hover.
6. The paper palette lives in `DESIGN.md` and `tailwind.config.ts`. Stitch prompts remain
   layout/content only; updating the shared Stitch design system asset is a separate,
   owner-approved step.

## Consequences

**Good**

- A coherent reading-room feel; light surfaces are easier to read in daylight.
- No component rewrite, because token names survive the inversion.
- Reversible from one palette file (plus the `DESIGN.md` record).

**Bad**

- Token names now lie: `ink` is light and `parchment` is dark text. Semantic migration is debt.
- Every contrast pair needs re-checking, and illustrations made for dark backgrounds may look
  pasted onto paper.
- Tape pseudo-elements are clipped by `overflow-hidden` cards and cannot coexist with existing
  `::before` decorations; the quote-mark card loses its left tape corner.
- A transform on every card can interact with sticky or fixed descendants and with animations.

## Implementation notes

- `tailwind.config.ts` palette, `app/globals.css` (card strips, torn utility, map palette,
  selection/focus, light `color-scheme`), `DESIGN.md` §1–§4, `.stitch/SITE.md`,
  `components/game/RewardCard.tsx`.
- Tests are style-agnostic. Verify with `npm test`, `npm run typecheck` and `npm run build`, then
  eyeball contrast on the key routes.

## Related decisions

- ADR-0005 (design source of truth), ADR-0014 (Collage paper aesthetic), ADR-0021 (reward cards).
