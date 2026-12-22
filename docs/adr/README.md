# Architecture Decision Records

ADRs for **The Scholar's Library**. Each record captures context, decision, and consequences.
Accepted records are binding; write a new record to supersede an old one rather than editing it.

## Index

| ADR | Title | Status | Date |
| --- | --- | --- | --- |
| [0001](0001-nextjs-app-router.md) | Use Next.js App Router with TypeScript | Accepted | 2026-12-16 |
| [0002](0002-vitest.md) | Use Vitest for automated testing | Accepted | 2026-12-16 |
| [0003](0003-supabase-realtime.md) | Use Supabase Realtime for multiplayer rooms | Accepted | 2026-12-16 |
| [0004](0004-content-model.md) | Keep verified quote content as typed in-repo datasets | Accepted | 2026-12-16 |
| [0005](0005-design-source-of-truth.md) | Stitch screens and DESIGN.md as the design source of truth | Accepted | 2026-12-16 |
| [0006](0006-pure-game-engine.md) | Keep the game engine pure and UI-agnostic | Accepted | 2026-12-16 |
| [0007](0007-mdx-longform.md) | Author long-form atlas articles as MDX with validated frontmatter | Accepted | 2026-12-16 |
| [0008](0008-interactive-mind-map.md) | Build the mind map with React Flow from frontmatter links | Accepted | 2026-12-16 |
| [0009](0009-hybrid-access.md) | Use hybrid access for atlas content | Accepted | 2026-12-16 |
| [0010](0010-scenario-registry.md) | Register campaigns and scenarios as data | Accepted | 2026-12-16 |
| [0011](0011-geographic-atlas-map.md) | Use @world-map/core for a geographic Atlas map | Accepted | 2026-12-16 |
| [0012](0012-verified-attribution.md) | Enforce verified attribution and cross-campaign content rules | Accepted | 2026-12-16 |
| [0013](0013-modern-rights-policy.md) | Apply a rights-clearance policy to modern works | Accepted | 2026-12-16 |
| [0014](0014-collage-desk.md) | Add The Collage Desk as a local-only creative mode | Accepted | 2026-12-16 |
| [0015](0015-verified-evidence.md) | Require evidence behind the verified flag | Accepted | 2026-12-16 |
| [0016](0016-progress-record.md) | Fix the progress record shape before auth exists | Accepted | 2026-12-16 |
| [0017](0017-relay-event-contract.md) | Use a typed, server-authoritative Realtime event contract | Accepted | 2026-12-16 |
| [0018](0018-custom-svg-concept-graph.md) | Render the concept graph as a custom SVG with a deterministic force layout (supersedes the renderer choice in 0008) | Accepted | 2026-12-16 |
| [0019](0019-cross-era-distractors.md) | Draw speaker-round distractors from the global thinker pool | Accepted | 2026-12-17 |
| [0020](0020-scenario-finale.md) | Add a data-driven, unscored finale puzzle to each scenario | Accepted | 2026-12-17 |
| [0021](0021-scenario-reward-artifacts.md) | Grant per-scenario reward artifacts (picture card and title) | Accepted | 2026-12-17 |
| [0022](0022-paper-space-theme.md) | Replace the dark library with an aged-paper space | Accepted | 2026-12-17 |
| [0023](0023-turn-based-verse-relay.md) | Make Verse Relay a turn-based next-verse game | Accepted | 2026-12-17 |
| [0024](0024-collage-card-model-and-browser.md) | Extend the Collage Desk card model and add a pinned deck browser (supersedes part of 0014) | Accepted | 2026-12-19 |
| [0025](0025-source-check-rounds.md) | Teach source criticism with explicit transmission metadata and source-check rounds | Accepted | 2026-12-20 |
| [0026](0026-collage-deck-excludes-thinker-names.md) | Exclude thinker-name cards from the Collage deck (supersedes the deck-composition clause of 0014) | Accepted | 2026-12-22 |
| [0027](0027-progress-v3-review-schedule.md) | ProgressRecord v3: spaced-review schedule, reflections and daily-challenge completion | Accepted | 2026-12-22 |

## Status values

Proposed · Accepted · Deprecated · Superseded · Rejected
