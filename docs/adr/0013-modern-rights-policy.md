# ADR-0013: Apply a rights-clearance policy to modern works

**Status:** Accepted
**Date:** 2026-12-16
**Deciders:** Project owner

## Context

The eight newly approved campaigns extend the product into the 19th, 20th and 21st centuries, and
include a **Philosophy in Literature** campaign that feeds new passage packs for Verse Relay.
Most of those texts are **copyrighted**, unlike the Greek, Roman, medieval, Upanishadic and
classical Chinese sources used so far. ADR-0012 governs attribution *accuracy*; it says nothing
about the right to reproduce a line.

Specific hazards: Kafka, Borges, Celan, Eliot, Frost, Beckett and 20th-century philosophy
(Wittgenstein's *Philosophical Investigations*, Sartre, Foucault, Butler, Rawls, etc.) remain under
copyright in many jurisdictions. Public-domain status also varies by country and by translation —
a public-domain original can have a copyrighted modern translation.

## Considered Options

- **Rights metadata + strict gating** — classify every item, restrict relay passages to cleared
  texts, and allow only short cited excerpts elsewhere.
- **Assume fair use / fair dealing** — convenient but jurisdiction-dependent and unsuitable for a
  product that reproduces verse lines verbatim.
- **Exclude all post-1928 content** — safe but would gut four of the eight new campaigns.

## Decision

Add a **rights-clearance layer** alongside the accuracy layer:

1. Every `Quote`, `Passage` and article excerpt carries `rightsStatus`:
   `public-domain` | `cleared` | `excerpt-with-citation` | `restricted`.
2. **Verse Relay passage packs accept only `public-domain` or `cleared` texts**, with edition and
   translation year recorded. Copyrighted translations of public-domain originals are not eligible.
3. Atlas articles about modern thinkers may quote **short excerpts with citation** for commentary,
   but may not reproduce substantial passages. The `article-source-caveat` Source note panel shows
   the rights status alongside the attribution caveat.
4. Campaign quiz rounds for modern scenarios use **short, cited, verified lines** or
   `spot-the-fake` / `which-work` / `which-school` / `chronology` question kinds that do not require
   reproducing long text.
5. `restricted` items are excluded from game pools entirely and can only be referenced by title.
6. `docs/THIRD_PARTY_NOTICES.md` is extended with any licensed modern text and its attribution.
7. `content-integrity.test.ts` asserts `rightsStatus` on every modern-era item and that no
   `restricted` or uncleared item enters a passage pack.

**Default when uncertain: exclude.** Rights status is recorded per item, not assumed per author.

## Consequences

**Good**

- Verse Relay stays legally safe while the atlas can still cover modern philosophy and literature.
- Jurisdiction and translation issues are visible in data rather than hidden in prose.
- The design's `publicDomain` flag gets a proper enum instead of a brittle boolean.

**Bad**

- Many 20th-century literary works cannot become verse rounds; the Philosophy in Literature
  campaign yields fewer passage packs than its three scenarios suggest.
- Every modern content item needs an extra classification decision at authoring time.
- Some famous modern lines can only be paraphrased or referenced, not quoted.

**Risks & mitigations**

- *Jurisdiction drift:* record the jurisdiction assumption in `rightsStatus` notes and prefer
  texts in the US public domain with a conservative margin.
- *Accidental reproduction:* the integrity test is the gate; CI fails on uncleared passage packs.

## Implementation notes

- Replace `publicDomain: boolean` in the `Quote`/`Passage` schema with `rightsStatus` plus
  `translationYear?` and `jurisdictionNotes?`; keep a derived `publicDomain` getter for display.
- Add `RightsNote` to the approved MDX component set (ADR-0007) and to `DESIGN.md` component patterns.
- The `article-source-caveat` screen is the visual reference for showing status beside a caveat.

## Related decisions

- ADR-0012 (accuracy rules), ADR-0004 (typed content datasets), ADR-0007 (MDX articles),
  ADR-0010 (registry), ADR-0011 (geographic map).
