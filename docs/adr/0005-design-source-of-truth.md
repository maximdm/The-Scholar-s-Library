# ADR-0005: Stitch screens and DESIGN.md as the design source of truth

**Status:** Accepted
**Date:** 2026-12-16
**Deciders:** Project owner

## Context

The user asked for a designed UI. Five desktop screens were generated in Stitch with a curated
dark-academia design system, and their tokens were synthesized into `DESIGN.md`. If the
implementation invents its own colors and spacing, the generated screens and the shipped app
will drift apart. We need one contract for both Stitch prompts and code.

## Considered Options

- **Stitch screens + DESIGN.md as contract** — visual reference and semantic token doc; code
  translates tokens into Tailwind theme values.
- **Design directly in code** — faster for a solo developer, but loses the generated reference
  and the ability to iterate visually with Stitch.
- **No design system** — unacceptable for a game whose mood is the differentiator.

## Decision

Treat the five generated screens and `DESIGN.md` as the source of truth. All future Stitch
prompts reference the existing design system and never repeat hex values or font names. The
Next.js app maps the documented tokens into its Tailwind theme once, and components consume
those token names only.

## Consequences

**Good**

- New screens generated in Stitch remain consistent with the shipped app.
- Design decisions are reviewable as text, not only as screenshots.
- Accessibility contrast rules are documented alongside color roles.

**Bad**

- A token change must be made in two places (Stitch design system and app theme), then verified.
- Stitch V1 export of HTML/screenshots is a manual step deferred to the implementation pass.

## Implementation notes

- On implementation start, export the five HTML files from Stitch into `.stitch/designs/` and
  validate them against `DESIGN.md` before moving any asset into `public/`.
- Add the Material Symbols Outlined, Playfair Display, Public Sans, and Source Serif 4 font
  loading to the app shell.
- Keep `DESIGN.md` updated when design variants are approved; do not let code become the de facto
  spec.

## Related decisions

- ADR-0001 (framework), ADR-0006 (component separation).
