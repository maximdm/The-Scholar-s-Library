# ADR-0018: Render the concept graph as a custom SVG with a deterministic force layout

**Status:** Accepted
**Date:** 2026-12-16
**Deciders:** Project owner

## Context

ADR-0008 chose React Flow for the mind map and, more importantly, decided that graph data is
derived from article frontmatter. The first implementation kept the derivation but showed the
graph in React Flow with a naive circular layout. In review the owner reported the mind map as
effectively unusable: a ring of small default nodes, unreadable labels, no focus or highlighting,
and awkward behaviour on mobile. React Flow's own chrome and interactions also fought the
Scholar's Library design, and it added a large client bundle for a graph of a few dozen nodes.

The derivation principle from ADR-0008 is sound and should stay. The renderer choice is what
needs revisiting.

## Considered Options

- **Keep React Flow, restyle heavily** — familiar canvas, but we would still be overriding its
  defaults, and its pan/zoom model does not solve label overlap or neighbour focus.
- **D3 force simulation** (`d3-force` + `d3-selection`) — proven layout, but a second rendering
  model and a new dependency for a graph that is small in Phase 1.
- **Custom SVG with a small deterministic force layout** — full control of shape, colour,
  accessibility and responsiveness; no new dependency; the layout is a pure function that can be
  unit-tested.

## Decision

Render the concept graph as **our own SVG** using a **deterministic force-directed layout** in
`lib/graph/layout.ts` (repulsion between all pairs, spring attraction along edges, centre gravity,
cooling). Node and edge data still come from frontmatter via `buildGraph` (ADR-0008 unchanged).
`@xyflow/react` is removed.

Interaction and accessibility:

- Node kinds are distinguished by **shape as well as colour**: thinkers are circles, ideas rounded
  rectangles, schools pills, works diamonds.
- Selecting a node highlights it and its direct neighbours and dims the rest; the detail panel
  lists each connection with its edge kind and lets you jump to the neighbour.
- Nodes are focusable (`tabIndex`, `role="button"`, Enter/Space) with a visible gold focus ring.
- The SVG has a `role="img"` summary label and a horizontally scrollable container on small screens
  so labels never shrink below legibility.
- The layout is deterministic: no `Math.random()` in render, so server and client agree and the
  output is reproducible in tests.

## Consequences

**Good**

- Readable, on-brand graph with real neighbour focus and keyboard access.
- One fewer dependency and a smaller client bundle.
- The layout is a pure function covered by unit tests (determinism, bounds, separation, connected
  nodes closer than average, real atlas graph).
- No hydration risk from randomised positions.

**Bad**

- We own the layout quality; large graphs will need clustering or culling sooner than a mature
  library would.
- No built-in pan/zoom/minimap; Phase 1 relies on the container's horizontal scroll and node
  selection. A zoom control can be added later if the graph grows.
- ADR-0008's renderer decision is now historical; this record supersedes it while keeping its
  derivation principle.

## Implementation notes

- `lib/graph/layout.ts` exports `forceLayout(nodeIds, edges, { width, height, iterations, padding })`.
- `components/atlas/GraphCanvas.tsx` renders the SVG, filters by node kind, and owns selection.
- `tests/graph-layout.test.ts` covers the layout; `app/atlas/mind-map/page.tsx` maps articles to
  nodes with `sectionHref`.

## Related decisions

- Supersedes the renderer choice in ADR-0008 (derivation from frontmatter remains).
- ADR-0007 (article frontmatter), ADR-0011 (geographic map is a separate view).
