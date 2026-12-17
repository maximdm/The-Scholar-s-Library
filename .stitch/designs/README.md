# Generated designs

**116 screens** have been generated in Stitch using the **Scholar's Library** design system: the
original core set, passes that actioned every Stitch suggestion, the geographic Map of Thought
pages, the two owner-supplied campaigns, the accuracy-policy screens, all 35 screens for campaign
set #3, and twenty-five Collage Desk screens. Full HTML and screenshots live in the Stitch project;
resource names are in `../metadata.json`.

Stitch project: https://stitch.withgoogle.com/projects/17319456948723284114

## Core game screens

| Slug | Screen |
| --- | --- |
| `home` | Original landing (superseded by `library-index-refined`) |
| `library-index` / **`library-index-refined`** | Central hub — refined gateways and featured-quote banner |
| `campaign-hub` / **`campaign-hub-refined`** | Campaign index — refined mission hierarchy and side panels |
| `king-of-elements` | Ancient Greece / philosophy round (revealed state) |
| `geometers-court` | Ancient Greece / maths round |
| `measure-of-the-world` | Ancient Greece / natural discovery round |
| `politicizing-philosophizing` | Rome / politics & philosophy round |
| `verse-relay-lobby` | 4-player room lobby |
| `verse-relay-round` / **`relay-round-refined`** | Live round — refined option rhythm and leaderboard columns |

## Game states and mobile variants

| Slug | Screen |
| --- | --- |
| `daily-challenge` | Daily Quote challenge with streak calendar |
| `mission-unanswered` | Quiz round before any answer is selected |
| `mission-wrong` | Wrong-answer feedback state |
| `mission-hint` | Hint-revealed state with two options removed |
| `mission-summary` / **`mission-summary-mobile`** | End-of-scenario stars, results and unlocks |
| `mission-mobile` | Mobile quiz round with sticky action bar |
| `mobile-lobby` | Mobile 4-player lobby with sticky Ready/Start bar |
| `daily-challenge-mobile` | Mobile daily challenge with horizontal streak strip |
| `lobby-chat` | Lobby with expanded chat panel |
| `avatar-picker` | Avatar picker modal over the lobby |
| `relay-reveal` | Post-reveal state with scoring strip |
| `relay-mobile` / **`relay-mobile-chat-active`** | Mobile live relay round and its Chat-active tab state |

## Atlas screens

| Slug | Screen |
| --- | --- |
| `philosopher-profile` / **`philosopher-profile-refined`** | Pythagoras long-form article |
| **`scholar-notes-unlocked`** | Pythagoras with the full unlocked Scholar's notes visible |
| `idea-page` / **`idea-page-refined`** | "The Arche" article |
| **`apeiron-idea-article`** | "The Apeiron (the Boundless)" article |
| **`stoicism-school-article`** | First school article — Stoicism |
| `mind-map` | Interactive graph overview |
| `mindmap-tooltip` | Hover tooltip state |
| `mindmap-stoicism` | Stoicism node selected |
| `mindmap-mobile` | Mobile mind map with bottom-sheet detail |
| **`mindmap-mobile-search-overlay`** | Mobile map with search results overlay |
| **`mindmap-mobile-filter-sheet`** | Mobile map with filter bottom sheet |
| `heraclitus-article` | Second long-form thinker article |
| `idea-mobile` | Mobile idea article |

### Geographic Map of Thought (ADR-0011)

| Slug | Screen |
| --- | --- |
| `thought-map-desktop` | Mediterranean map, filters, place detail, Map / Concept Graph switch |
| `thought-map-mobile` | Mobile map with filter chip sheet and place bottom sheet |
| `thought-map-asia` | Asia & Indian subcontinent view demanded by the new campaign |
| `thought-map-medieval` | Medieval-world view with a 500–1400 period filter |

This uses the owner-supplied `@world-map/core` (geographic country-level renderer). It does **not**
replace the concept graph (ADR-0018) — both views are offered side by side. See ADR-0011 and
`docs/THIRD_PARTY_NOTICES.md` for the vendoring and attribution requirements.

### Asian Thought campaign (owner-supplied)

| Slug | Screen |
| --- | --- |
| `hundred-schools` | Hundred Schools of Thought quiz round |
| `upanishads` | Indian Upanishads quiz round |
| `long-bridge` | The Long Bridge quiz round |
| `campaign-hub-asia` | Campaign hub with Asian Thought expanded |

Stitch's suggestions for these were unanswered/summary states, mobile versions, and an expanded
Indian Upanishads card — logged as pending. The Asia map screen suggests a Concept Graph view for
Asia, a mobile version, and selecting China / Qufu as the active marker.

### Dark Ages, Bright Thought campaign (owner-supplied #2)

| Slug | Screen |
| --- | --- |
| `morning-of-night` | The Morning of Night quiz round (500–900) |
| `christian-philosophers` | Christian Philosophers quiz round (1000–1400) |
| `laic-europe` | Laic Europe quiz round (1000–1400) |
| `no-europe` | No Europe quiz round (1000–1400) |
| `campaign-hub-dark-ages` | Campaign hub with Dark Ages expanded, showing all four scenarios |

Their Stitch suggestions were unanswered and summary states, mobile versions, and a wrong-answer
state for No Europe. The medieval map suggests a 500–900 period state, a Concept Graph view and a
mobile version. All logged as pending.

### Accuracy-policy screens (ADR-0012)

| Slug | Screen |
| --- | --- |
| `spot-the-fake-round` | No Europe spot-the-fake round with an impostor reveal and source chips |
| `article-source-caveat` | Ockham article with a Source note panel and Verified attribution badge |

These make the binding caveats, `isFake` pools and visible provenance rules concrete in the UI.
Their suggestions (unanswered state, mobile version, footnote popover, expanded Scholar's notes)
are logged as pending.

### Campaign set #3 (8 campaigns, 35 screens)

27 scenario quiz rounds and 8 campaign hub screens, one per campaign:

| Campaign | Scenario slugs | Hub slug |
| --- | --- | --- |
| Renaissance & Reformation | `renaissance-humanists`, `renaissance-new-heavens`, `renaissance-faith-power` | `campaign-hub-renaissance` |
| Enlightenment Salon | `enlightenment-rationalists`, `enlightenment-empiricists`, `enlightenment-salon`, `enlightenment-critical` | `campaign-hub-enlightenment` |
| The Long 19th Century | `nineteenth-idealism`, `nineteenth-suspicion`, `nineteenth-useful-minds` | `campaign-hub-nineteenth` |
| The 20th Century | `twentieth-linguistic-turn`, `twentieth-phenomenology`, `twentieth-structures`, `twentieth-critical-theory` | `campaign-hub-twentieth` |
| Contemporary & Global | `contemporary-minds-machines`, `contemporary-justice`, `contemporary-decentering`, `contemporary-decolonial` | `campaign-hub-contemporary` |
| Women in the Library | `women-forgotten-shelf`, `women-public-voice`, `women-rewriting-canon` | `campaign-hub-women` |
| Philosophy in Literature | `literature-stage`, `literature-novel`, `literature-poem` | `campaign-hub-literature` |
| Ways of Knowing | `knowing-sceptics`, `knowing-logicians`, `knowing-facts` | `campaign-hub-knowing` |

**The text in these screens is illustrative** — layout placeholders. Every shipped line passes the
ADR-0012 accuracy gate and the ADR-0013 rights gate. Stitch suggested unanswered, summary,
wrong-answer and mobile states for these rounds; all are logged as pending in `../metadata.json`,
along with map presets for the new eras.

### The Collage Desk (ADR-0014)

| Slug | Screen |
| --- | --- |
| `collage-desk` | Main canvas with deck, filters, a dragged card, composition strip and saved collages |
| `collage-draw` | Dealt hand fanned above an empty drop-zone canvas |
| `collage-finished` | Titled composition, assembled line, Sources panel and export actions |
| `collage-mobile` | Mobile canvas with scrolling card tray and sticky actions |
| `collage-saved-preview` | Saved-collage preview modal over the desk |
| `collage-filter-sheet` | Mobile filter chip sheet (era / school / card kind) |
| `collage-export-preview` | Export preview modal with Image / Text format switch |
| `collage-three-cards` | Exactly three cards placed, with connecting lines |
| `collage-reordering` | Composition strip in editing mode with a lifted slot |
| `collage-empty` | Empty new-collage desk with a dashed drop zone |

Cards show source chips linking to atlas articles, and every card comes from the rights-cleared
content pool.

### Collage follow-up pass — all cleared

The six suggestions from the first collage pass (saved preview, filter chip sheet, export preview,
three-cards-placed, card-reordering, empty state) are all designed above.

### Collage follow-up pass 2 — all cleared

| Slug | Screen |
| --- | --- |
| `collage-delete-confirm` | Delete-confirmation dialog over the saved preview |
| `collage-export-text` | Export modal with Text tab active and .md preview |
| `collage-card-popover` | Card-inspection popover with source, rights line and actions |
| `collage-saved-preview-mobile` | Mobile saved-collage bottom sheet |
| `collage-export-preview-mobile` | Mobile export bottom sheet |
| `collage-three-cards-mobile` | Mobile three-cards-placed state |
| `collage-reordering-mobile` | Mobile reordering strip in editing mode |
| `collage-empty-mobile` | Mobile empty desk |

### Collage follow-up pass 3 — all cleared

| Slug | Screen |
| --- | --- |
| `collage-delete-confirm-mobile` | Mobile delete-confirmation dialog |
| `collage-export-text-mobile` | Mobile export sheet with Text tab active |
| `collage-card-popover-mobile` | Mobile card-inspection panel |
| `collage-saved-empty-mobile` | Mobile saved-collages empty state |
| `collage-copied` | Export modal with "Copied!" confirmation toast |
| `collage-empty-after-delete` | Desk with empty saved list after deletion |
| `collage-dealt-hand-mobile` | Mobile dealt hand above an empty drop zone |

New suggestions from this pass, logged as pending: a "How saving works" info modal, a save-collage
confirmation modal, a mobile Saved Collages sheet with items, a desktop Saved Collages empty state,
a mobile "Copied!" state, a mobile Image export tab, a mobile post-deletion state, the desk after
"Start a new collage", and a post-deletion toast.

### Mobile-first redesign set (120 total)

| Slug | Screen |
| --- | --- |
| `mobile-hub-v2` | Home: editorial headline, search, Continue card, 4 surface grid, recent reads, shelf quote |
| `mobile-campaign-v2` | Library: star progress, filter chips, large scenario cards, collapsed campaigns |
| `mobile-quiz-v2` | Quiz: segmented progress, big quote, stacked answers, sticky Lock answer, feedback state |
| `mobile-atlas-v2` | Atlas: search, filter chips, graph/map feature cards, grouped article list |

These use the same Scholar's Library design system as everything else; only layout and structure were
described in the prompts (never colors, fonts or roundness). Stitch suggested spacing/hierarchy
refinements, a warmer variant, filtered/tab states and a wrong-answer state for the quiz.

**Status: implemented in the app** (2026-12-16) as the mobile-first layouts of `/`, `/campaign`,
the quiz round and `/atlas`.

Bold slugs are the preferred versions where a refined replacement exists.

## Final follow-up pass — all cleared

| Item | Screen |
| --- | --- |
| Mobile lobby | `mobile-lobby` |
| Mobile daily challenge | `daily-challenge-mobile` |
| Mobile summary | `mission-summary-mobile` |
| Unlocked "Scholar's notes" state | `scholar-notes-unlocked` |
| Apeiron idea article | `apeiron-idea-article` |
| Stoicism school article | `stoicism-school-article` |
| Active-tab chat state | `relay-mobile-chat-active` |
| Search-overlay state for mobile map | `mindmap-mobile-search-overlay` |
| Filter bottom-sheet state (also logged) | `mindmap-mobile-filter-sheet` |

New suggestions from this pass, logged in metadata as pending: mobile Quote Archive, mobile
unlocked-article states, mind map empty-search state, other school articles, a 2-player waiting
lobby variant, an expanded mobile chat drawer, a post-reveal mobile state, Flux/Logos idea articles,
and a mobile Stoicism article.

## Note on the refinement edits

`edit_screens` reported success twice for five targeted edits but the HTML never changed, matching
the known Stitch persistence issue. The refinements were delivered as new, refined replacement
screens instead, as documented above.

## Export step (implementation pass)

Download each `htmlFile` and `screenshotFile` from `metadata.json` via `tools.stitch.download_file`
and write them here as `<slug>.html` / `<slug>.png`, validate against `../../DESIGN.md`, then move
approved assets into the app's `public/` folder.
