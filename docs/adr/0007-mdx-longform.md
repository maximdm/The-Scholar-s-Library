# ADR-0007: Author long-form atlas articles as MDX with validated frontmatter

**Status:** Accepted
**Date:** 2026-12-16
**Deciders:** Project owner

## Context

The owner confirmed that philosopher and idea pages should be **long-form articles**, not cards.
These entries need rich prose plus structured metadata (era, school, tags, lifespan, related
people/ideas, locked/deep sections) that feeds the mind map, search, and hybrid unlock rules.
Quotes used in gameplay remain typed datasets (ADR-0004); article prose is a different kind of
content and should not be forced into the same shape.

## Considered Options

- **MDX files with schema-validated frontmatter** — prose-first authoring, imports reusable
  components (pull quote, definition card, unlock panel), versioned with git, statically rendered.
- **Plain Markdown** — simplest, but no embedded components and weaker metadata validation.
- **Headless CMS** — friendly for non-developers, but adds a service and a publishing pipeline
  before we have the content.

## Decision

Store thinker and idea articles as **MDX** under `content/thoughts/` with frontmatter validated by
a Zod schema at build time. A shared `ArticleLayout` renders every article; MDX imports only
approved components (`PullQuote`, `DefinitionCard`, `UnlockPanel`, `SeeAlso`).

## Consequences

**Good**

- Long-form writing stays readable in source form and reviewable in PRs.
- Frontmatter is the single source for graph nodes/edges, tags, era filters, and unlock gating.
- Static rendering keeps article pages fast and indexable (important for open summaries).

**Bad**

- Authors need basic Markdown/MDX familiarity; a content tool is a Phase 3 item.
- Frontmatter drift breaks the build — mitigated by schema validation and a content-integrity test.

## Implementation notes

- Frontmatter fields: `slug`, `kind` (thinker|idea), `title`, `summary`, `era`, `school`, `tags`,
  `lifespan?`, `related`, `deepUnlockedBy`, `verified`.
- Split each article into an open `summary` block and a `deep` block so ADR-0009 can gate it.
- Derive graph nodes from articles; do not maintain a separate hand-written node list.

## Related decisions

- ADR-0004 (typed quote datasets remain in TS), ADR-0008 (graph derives from frontmatter),
  ADR-0009 (hybrid gating of the deep block).
