# ADR-0008: Build the mind map with React Flow from frontmatter links

**Status:** Accepted
**Date:** 2026-12-16
**Deciders:** Project owner

## Context

The owner chose an **interactive graph** of philosophers and ideas over static diagrams. Nodes must
link to long-form articles, support search/filter/zoom, and be explorable on desktop and mobile.
Graph data already exists implicitly in article frontmatter (`related` links), so we should derive
it rather than maintain a second source of truth.

## Considered Options

- **React Flow (`@xyflow/react`)** — mature React graph canvas with pan/zoom, custom nodes,
  minimap/controls, and good accessibility hooks. Fits the App Router as a Client Component.
- **D3 force simulation** — maximum layout control, but we would build interactions and React
  integration ourselves.
- **Static SVG diagrams** — rejected by the owner; not explorable.

## Decision

Use **React Flow** for the mind map canvas. Nodes and edges are derived at build time from MDX
frontmatter (ADR-0007), with explicit edge kinds (`influenced`, `opposed`, `taught`, `wrote`,
`developed-from`). Clicking a node opens a detail panel with "Read full article" and "Open in
campaign" actions.

## Consequences

**Good**

- Fast delivery of a genuinely explorable map with standard zoom/pan/filter behavior.
- Graph stays in sync as articles are added, because it is derived from the same frontmatter.
- Node detail panel reuses the article summary, respecting hybrid access.

**Bad**

- Adds a client-side dependency and a Client Component boundary within the App Router.
- Large graphs need viewport culling / clustering; Phase 1 keeps the node set small.

## Implementation notes

- `lib/graph/build.ts` reads article frontmatter and emits typed `nodes.ts` / `edges.ts`.
- Node kinds are distinguished by shape and border treatment, not color alone (accessibility).
- Deep-link to a node via `?node=slug` so map state is shareable.

## Related decisions

- ADR-0007 (frontmatter source), ADR-0009 (node detail respects unlocks).
