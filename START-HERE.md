# Start here

One page of orientation. Everything else in the repository is reference material.

## What this is

**The Scholar's Library** is a philosophy product with four surfaces:

- **Library** (`/campaign`) — scenario quiz rounds: read a verified line, name the thinker, then
  solve a short finale for a picture card.
- **Atlas** (`/atlas`) — long-form MDX articles, a concept graph and a geographic Map of Thought.
- **Verse Relay** (`/multiplayer`) — a live 4-player poem round, plus solo verse practice.
- **The Collage Desk** (`/collage`) — unscored, untimed arrangement of verified quote cards.

The product is Next.js + TypeScript, with Supabase for relay rooms and localStorage for progress.

## Run it

On a fresh clone, build the vendored map library **before** installing at the root:

```bash
cd vendor/world-map && npm install && npm run build && cd ../..
npm install
npm run dev        # http://localhost:3000
```

The release gate:

```bash
npm test
npm run typecheck
npm run build
```

Without Supabase environment variables, Verse Relay falls back to an in-memory store with
polling and still works locally.

## Where the truth lives

When documents disagree, the higher one wins:

1. `.stitch/SITE.md` — constitution and confirmed owner decisions
2. `DESIGN.md` — visual source of truth and tokens
3. `docs/adr/` — binding technical decisions (never edit an accepted ADR; supersede it)
4. `docs/PLAN.md` — exhaustive product, content and delivery spec
5. `plan.md`, `milestones.md`, `README.md` — execution and tracking
6. `.stitch/metadata.json`, `.stitch/designs/README.md` — generated screen inventory

## How the code is arranged

- `lib/campaign/registry.ts` is data: campaigns and scenarios are entries, not page logic.
- `lib/game/` is the pure engine; `lib/realtime/contract.ts` is the single relay command schema.
- `content/thoughts/**/*.mdx` are articles; graph nodes are derived from frontmatter.
- `content/quotes/*.ts` are verified quote pools; every item carries a source, review date, caveat
  where needed, and a rights status.
- `tests/` is the integrity gate. Run it before calling anything done.

## Read next

- `README.md` for the product snapshot
- `AGENTS.md` for the binding conventions if you are an AI agent or contributor
- `docs/PLAN.md` for the full roadmap
- `docs/adr/README.md` for the decision index
