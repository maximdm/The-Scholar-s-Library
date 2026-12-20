# The Scholar's Library

A philosophy product in two halves: **scenario-based games** that teach you who said what, and an
**atlas** of long-form articles plus an interactive mind map of philosophers and ideas.

**Current phase:** Phase 2 in progress (M7) after Phase 1 completed (M1–M6) — playable scenarios
across Ancient Greece, Rome, Asian Thought, Dark Ages, Renaissance & Reformation, Enlightenment
Salon, The Long 19th Century, The 20th Century and Ways of Knowing, plus a campaign hub, an atlas
with hybrid unlocks and concept/geographic maps, a live 4-player Verse Relay, the client-only
Collage Desk, scenario finales with picture-card rewards, and a CI-enforced release gate. The
remaining registered scenarios and articles are not authored yet. The Vitest suite, typecheck and
build are the release gate.

**Supabase is connected and verified.** Keys live in `.env.local` (gitignored); both migrations
were pushed with the CLI and `npm run supabase:check` + `npm run supabase:verify` are fully green.
See `docs/SUPABASE_SETUP.md`. If `.env.local` is removed, Verse Relay falls back to an in-memory
store with polling and remains functional locally.

## Confirmed decisions

| Area | Decision |
| --- | --- |
| Product name | The Scholar's Library |
| Verse Relay | Real-time rooms, **4 players** |
| Mind map | Interactive, explorable graph |
| Atlas entries | Long-form articles |
| Access | Hybrid — summaries open, deeper notes and quotes unlock through play |
| New content | Owner will supply further campaigns and scenarios; registry must be data-driven |
| Maps | Concept graph (custom SVG, ADR-0018) **plus** a geographic Map of Thought using vendored `@world-map/core` (ADR-0011) |
| Campaigns | 12 campaigns / 38 scenarios (4 core + Asian Thought + Dark Ages + campaign set #3) |
| Accuracy | Binding attribution rules — caveats, verified flags, aliases, source criticism as play (ADR-0012) |
| Collage | The Collage Desk: shuffled verified-library cards, free arrangement, local save + export, no scoring (ADR-0014) |

## Phase 1 scenarios

| Campaign | Scenario | Roster |
| --- | --- | --- |
| Ancient Greece | The King of Elements | Heraclitus, Anaximenes, Thales, Anaximander, Aristotle, Pythagoras |
| Ancient Greece | The Geometer's Court | Pythagoras, Aristotle, Thales, Eudoxus, Archimedes, Euclid |
| Ancient Greece | The Measure of the World | Aristotle, Eratosthenes, Claudius Ptolemy, and others |
| Rome | Politicizing Philosophizing | Cicero, Marcus Aurelius, Seneca, Epictetus |

## Next campaign — Asian Thought (registered, Phase 2)

| Scenario | Roster |
| --- | --- |
| Hundred Schools of Thought | Mozi, Confucius, Mencius, Li Kui, Laozi, Huangdi Neijing (a work) |
| Indian Upanishads | Uddalaka Aruni, Yajnavalkya, Kanada (Konada), Gautama Buddha, Nagarjuna, Adi Shankara |
| The Long Bridge | Zarathustra, Hypatia, Al-Farabi, Avicenna |

## Next campaign — Dark Ages, Bright Thought (registered, Phase 2)

Span 500–1400. Rosters **approved 2026-12-16**; the accuracy notes are binding (ADR-0012).

| Scenario | Period | Approved roster |
| --- | --- | --- |
| The Morning of Night | 500–900 | Boethius, Cassiodorus, Isidore of Seville, Pseudo-Dionysius, Eriugena, Alcuin |
| Christian Philosophers | 1000–1400 | Anselm, Abelard, Hildegard, Bonaventure, Aquinas, Duns Scotus, Ockham, Eckhart |
| Laic Europe | 1000–1400 | Adelard of Bath, William of Conches, Bernard of Chartres, Gerard of Cremona, Irnerius, John of Salisbury, Dante, Marsilius of Padua |
| No Europe | 1000–1400 | Al-Ghazali, Averroes, Ibn Tufayl, Maimonides, Judah Halevi, Ibn Khaldun, Ramanuja, Zhu Xi, Zhou Dunyi, Dogen |

## Campaign set #3 (approved)

| Campaign | Span | Scenarios |
| --- | --- | --- |
| Renaissance & Reformation | 1400–1650 | 3 |
| Enlightenment Salon | 1600–1800 | 4 |
| The Long 19th Century | 1789–1914 | 3 |
| The 20th Century | 1900–2000 | 4 |
| Contemporary & Global | 1945– | 4 |
| Women in the Library | cross-era | 3 |
| Philosophy in Literature | 1300–2000 | 3 |
| Ways of Knowing | 300 BCE–1970 | 3 |

Full rosters and scenario tables are in `docs/PLAN.md` §3.9.

## The Collage Desk (free creative mode)

A fourth surface, unscored and untimed: draw cards from a shuffled deck of verified-library words,
thinker names, ideas and short cleared quote fragments, then arrange them into a philosophical
thought or poem. Each card carries a source chip linking to its atlas article. Collages save in the
browser and export as text or an image — no account, no server, no sharing. See `docs/PLAN.md` §11
and ADR-0014.

## Running it

```
npm install
npm run dev          # http://localhost:3000
npm test
npm run typecheck
npm run build
```

On a fresh clone, build the vendored map library **before** `npm install`:

```
cd vendor/world-map && npm install && npm run build
```

The sectioned poem texts in `content/poems/` are generated from public-domain sources (Pope's
Odyssey, Longfellow's Inferno, Shakespeare's Othello, Jastrow & Clay's Gilgamesh from Project
Gutenberg, and Eminescu's Scrisoarea III from Romanian Wikisource). Download the source files
listed at the top of `scripts/build-poems.mjs`, then regenerate:

```
node scripts/build-poems.mjs <source-dir>
```

Routes: `/`, `/campaign` (hub), `/campaign/[scenario]`,
`/atlas/{thinkers,ideas,schools,works}/[slug]`, `/atlas/mind-map`, `/atlas/map`, `/multiplayer`,
`/multiplayer/[room]`, `/collage`, `/api/rooms/*`, `/THIRD_PARTY_NOTICES.md`.
Details in `plan.md`, `docs/SUPABASE_SETUP.md` and `docs/MAP_SPIKE.md`.

## Deploying

The app is a standard Next.js project and deploys to Vercel. `vercel.json` builds the vendored
map library before the app, mirroring CI (its `dist/` is gitignored upstream).

1. Import the GitHub repository at <https://vercel.com/new> and keep the Next.js preset.
2. Add the environment variables from `.env.local` under Project Settings → Environment
   Variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and
   `SUPABASE_SECRET_KEY`. Without them the app still builds and Verse Relay falls back to the
   in-memory store with polling.
3. Deploy. Add the deployed origin to the Supabase auth settings and apply both migrations
   (`npm run supabase:push`) if Verse Relay should use the live project. See
   `docs/SUPABASE_SETUP.md`.

## What is here

- `START-HERE.md` — the one-page orientation (what this is, how to run it, where the truth lives)
- `.stitch/SITE.md` — constitution and confirmed decisions
- `DESIGN.md` — semantic design system with exact tokens and page patterns
- `.stitch/metadata.json` — Stitch project and 116-screen inventory
- `.stitch/designs/README.md` — generated screen index and Stitch suggestions
- `docs/PLAN.md` — expanded product, content, and delivery plan
- `docs/adr/` — architecture decision records
- `docs/THIRD_PARTY_NOTICES.md` — licensing obligations
- `plan.md` — concise implementation plan (entry point)
- `agents.md` — conventions for AI coding agents
- `milestones.md` — delivery checkpoints and exit criteria
- `docs/MAP_SPIKE.md` — vendored `@world-map/core` validation report
- `docs/adr/0015`, `0016`, `0017`, `0018` — evidence-behind-verified, progress-record,
  relay-contract, and concept-graph-renderer decisions
- `docs/DEPENDENCY_NOTES.md` — upgrade rationale and dependency policy

## Designs

One hundred and sixteen screens (desktop and mobile, including geographic maps, all campaigns, source-criticism states and the collage mode) in the **The Scholar's Library** Stitch project using the
**Scholar's Library** design system, including all follow-up suggestion states:

https://stitch.withgoogle.com/projects/17319456948723284114

## Next steps

Phase 1 is complete. The open work is Phase 2 onward: author the remaining scenarios and articles,
finish campaign set #3, add auth plus cloud progress, and keep applying the accuracy and rights
rules to every new item. `docs/PLAN.md` has the exhaustive list; `START-HERE.md` is the short
version for newcomers.
