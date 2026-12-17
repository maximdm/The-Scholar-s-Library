# ADR-0012: Enforce verified attribution and cross-campaign content rules

**Status:** Accepted
**Date:** 2026-12-16
**Deciders:** Project owner

## Context

The owner approved the proposed Dark Ages, Bright Thought rosters and asked that the accuracy
notes raised alongside them be "taken into account". Those notes were previously advisory. With
eleven scenarios now registered — spanning Greek, Roman, Chinese, Indian, Persian, Islamic, Jewish,
Byzantine and Latin medieval sources — the risk of shipping a misattributed line grows with every
content pack. Several specific hazards are already known:

- Lines that are paraphrases, translations, later formulae or reports by another author.
- Pseudonymous corpora (Pseudo-Dionysius) and works later condemned (Eriugena, Eckhart, Marsilius).
- Spurious quotations (the "fables as fables" line attributed to Hypatia).
- Transliteration variants (Kanada / Konada / Kaṇāda).
- Thinkers appearing in more than one campaign (Al-Farabi, Avicenna, Shankara, Nagarjuna,
  Zarathustra, Hypatia).
- Anachronistic geography (modern ISO2 borders) and contested period labels ("Dark Ages").
- "Laic" being understood as clerical status rather than secular subject matter.

## Decision

Make the accuracy notes **binding content rules**, enforced by schema, tests and review, and add a
dedicated question kind for teaching source criticism.

1. **Caveat on every non-firsthand line.** Any quote that is a translation, paraphrase, later
   formula, pseudonymous attribution, oral-canon saying or a report by a later author must carry a
   non-empty `caveat` explaining its status. `verified: true` is required for all shipped quotes.
2. **Fabricated items are explicit.** `spot-the-fake` rounds use a dedicated `isFake: true` entry
   in the question pool. Fakes are excluded from the verified quote dataset and from article quote
   sets.
3. **Aliases are data, not special cases.** Accepted spellings and transliterations live in
   `aliases`; the matching engine normalises them and has unit tests for the variants.
4. **One article per entity.** A thinker, idea, school or work has exactly one article identified
   by its `slug`. Cross-campaign reuse means adding graph edges and distractor references to the
   existing article — never creating a duplicate entry.
5. **Geography and periods are orientation metadata.** `country` (ISO2), `region` and
   `periodStart`/`periodEnd` are aids, not historical claims. The map carries the "modern borders
   for orientation only" caption; edge figures (Ibn Khaldun d. 1406) are flagged in their caveats.
6. **"Laic" defined by subject.** The Laic Europe scenario covers secular subjects and
   institutions (natural philosophy, translation, law, medicine, political theory, vernacular
   letters), not clerical status. The mission note states this explicitly.
7. **Contested labels are disclosed.** "Dark Ages, Bright Thought" is kept as the owner's title,
   but its mission note explains the 500–1400 scope and that the term is contested.
8. **Source criticism is playable.** `spot-the-fake` is a first-class question kind with a reveal
   that explains *why* the impostor is spurious. Designed references: `spot-the-fake-round` and
   `article-source-caveat`.
9. **Visible provenance.** Article quote cards show a "Source note" panel for caveated lines and a
   "Verified attribution" badge; the footer links to `docs/THIRD_PARTY_NOTICES.md`.

## Consequences

**Good**

- Accuracy improves as content grows instead of degrading; new campaigns inherit a checklist.
- The atlas becomes a teaching tool: players learn that attribution is evidence, not trivia.
- Cross-campaign links (Averroes ↔ Al-Ghazali ↔ Avicenna, Zhu Xi ↔ earlier Confucians) strengthen
  the concept graph without duplicate articles.

**Bad**

- Authoring is slower: every line needs a source reference and a status judgement.
- Some beloved quotations cannot be used as genuine answer options and must be demoted to fakes.
- The integrity suite and MDX frontmatter schema must grow in step with new content types.

## Implementation notes

- Extend `content-integrity.test.ts`: assert `verified`, non-empty `caveat` for all flagged kinds,
  `isFake` items absent from article quote sets, unique slugs, and resolvable aliases.
- Add `spot-the-fake` to `QuestionKind` (already listed in the design) and to the round generator.
- Add `SourceNote` and `VerifiedBadge` MDX components to the approved component set (ADR-0007).
- Add `ArticleCaveatPanel` to `DESIGN.md` component patterns.

## Related decisions

- ADR-0002 (content integrity tests), ADR-0004 (typed quote datasets), ADR-0007 (MDX articles),
  ADR-0009 (hybrid access), ADR-0010 (registry), ADR-0011 (geographic map).
