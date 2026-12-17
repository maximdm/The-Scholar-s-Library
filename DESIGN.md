# Design System: Guess the Quote
**Project ID:** 17319456948723284114
**Stitch Design System:** Scholar's Library (`assets/4042012179345998052`)
**Source:** Synthesized from the five generated Stitch screens (home, campaign hub, mission round, multiplayer lobby, Verse Relay round). This is the source of truth for all future Stitch prompts and for the implementation tokens.

## 1. Visual Theme & Atmosphere

A scholar's reading room in daylight. The atmosphere is **aged-paper academia with museum-grade restraint** (ADR-0022): surfaces browned by age, dark sepia ink, and an antique-gold accent that behaves like a wax seal. Quotes are treated as artifacts mounted on paper strips — framed, centered, and given room to breathe.

Density is **medium and editorial**, not dense like a dashboard and not sparse like a landing page. Navigation and metadata are quiet; the active quote or verse is the loudest thing on screen. Depth comes from layered warm-paper surfaces (`surface-container-low` → `highest`) and hairline sepia borders rather than heavy drop shadows — the result is layered rather than floating. Motion should be slow and deliberate: gentle entry fades, a breathing timer ring, a restrained sepia shimmer on success. Avoid neon gradients, confetti, cartoon mascots, and the bright primary-button language of generic quiz apps.

## 2. Color Palette & Roles

Colors below are the exact tokens resolved by Stitch from the Scholar's Library system.

The material names are kept in code for compatibility (ADR-0022); in the paper
theme `ink` is the light page and `parchment` is the dark text.

### Foundation
- **Aged Paper** `#ece1c8` (`ink`) — primary background and base surface. The app canvas.
- **Deep Paper** `#e0d2b3` (`ink-deep`) — lowest surface, wells and recessed areas.
- **Loose Leaf** `#f3ead6` (`shelf`) — `surface-container-low`, subtle separation from the canvas.
- **Desk Paper** `#fbf6e9` (`desk`) — `surface-container`, the default raised panel and card.
- **Folded Paper** `#e4d6b8` (`wood`) — `surface-container-high`, interactive panels and hover states.
- **Foxed Edge** `#d5c4a1` (`frame`) — `surface-container-highest`, strongest surface step and card borders.

### Text
- **Sepia Ink** `#26211d` (`parchment`) — `on-surface` / `on-background`. Primary text.
- **Faded Sepia** `#4f4639` (`faded`) — `on-surface-variant`. Secondary text, captions, metadata.
- **Outline** `#6e614b` — visible stroke on inputs and inactive borders.
- **Outline Quiet** `#c8b998` — hairline dividers and quiet rules.

### Accents
- **Antique Sepia** `#755014` (`gold`) — `primary`. Primary actions, active navigation, focus, timer ring.
- **Dark Sepia** `#5d3f0c` (`gold-leaf`) — `primary-container`. Selected chips, progress fills, hover.
- **Paper on Sepia** `#fbf6e9` (`ink-on-gold`) — `on-primary`. Text on sepia buttons.
- **Soft Sand** `#e7d7b4` (`sand`) — supportive emphasis, paper slips, unlocked collectible chips.
- **Sand Container** `#e4d3ae` (`sand-container`) — secondary buttons and muted tags.
- **Powder Blue** `#33507f` (`blue`) — `tertiary`. Informational UI (hints, tooltips).
- **Blue Container** `#dbe4f5` (`blue-container`) — hint callouts and info panels.
- **Rose Error** `#9e2b24` (`rose`) — `error`. Wrong answers and validation.
- **Rose Container** `#f4d9d5` (`rose-container`) — error banners and wrong-option fills.
- **Sage Green** `#3f6b3a` (`green`) — correct next line / right place in Verses.
- **Sage Container** `#dfe9d4` (`green-container`) — correct-option fill.

Usage rule: gold signals **interaction and progress**, blue signals **help or right poem**, green signals **right place**, rose signals **error or wrong poem**, sand signals **achievement**. Do not use an accent color decoratively without one of those jobs.

## 3. Typography Rules

- **Display & headlines — Playfair Display** (500/600/700/800, plus italic 500). Used for the wordmark, page titles, hero headlines, and the "The Scholar's Library" masthead. Set display sizes with tight tracking (`tracking-tight`) and generous line height so the high-contrast serifs stay legible on paper surfaces.
- **Quotes & long-form — Source Serif 4** (400/500, italic 400, optical size axis). Used for the quote artifact, verse lines, and any passage the player reads. It is the "voice" of the library: literary but readable. Italic is reserved for quoted verse and source attributions.
- **UI labels — Public Sans** (400/500/600). Used for buttons, navigation links, HUD numbers, chips, eyebrows, and captions. Keep uppercase eyebrows widely tracked (`tracking-wide` / `tracking-wider`); keep body labels at normal tracking.
- **Icons — Material Symbols Outlined**, 100–700 weight, 0–1 fill. Icons always sit beside a label in primary controls; icon-only affordances are limited to familiar actions (copy, pause, close, fire/streak).

Hierarchy rule: one Playfair headline per view, Source Serif for the artifact, Public Sans for everything the player *does*.

## 4. Component Stylings

- **Buttons:** Pill-shaped when they are primary actions (`rounded-full`, seen 13× in the round screen and 8× in the lobby); subtly rounded rectangles (`rounded-lg`) for secondary and text buttons. Primary buttons use Antique Gold with Ink-on-Gold type; secondary buttons use Sand Container with Parchment type. Hover expands the adjacent gap by a hair (`group-hover:gap-2.5`) instead of scaling.
- **Cards / containers:** Paper strips (ADR-0022) — Desk Paper surfaces with hairline sepia borders, two tape corners and a small deterministic tilt (±0.65°), plus a whisper-soft shadow. `rounded-lg` for standard cards; large reading panels stay as sheets rather than slips. The torn edge (`.paper-torn`) is an opt-in variant and cannot be combined with tape.
- **Quote artifact:** The hero component. A wide raised panel with a thin gold rule above the text, Playfair/Source Serif quote set centered, and attribution either hidden behind a blur with a "Reveal" control or shown in italic Faded Ink. It should read as a museum label.
- **Answer options:** Two-by-two grid on desktop, stacked on mobile. Each option is a `rounded-lg` panel with a pill letter badge, generous `px-4 py-4` padding, and a hover state that lifts one surface step. Correct state borrows the gold/blue tokens; wrong state uses Rose Container with a calm explanation line.
- **Inputs / forms:** Recessed Deep Ink wells with an Outline stroke, Parchment text, and a gold focus ring. No floating labels. Chat input and invite-link field follow the same rule.
- **Chips & badges:** Compact paper labels, `px-3 py-1`, used for philosopher names, element collectibles, ready states, and room codes. Locked chips are Faded Sepia on Folded Paper; unlocked chips are Sepia Ink on Soft Sand.
- **Timer ring:** A circular gold stroke on a recessed dark track. It pulses gently in the last ten seconds; it never turns red — rose is reserved for wrong answers.
- **Divider:** A single hairline of `outline-variant`, used under section headers and between the artifact and the answer grid.

## 5. Layout Principles

- **Rhythm:** Spacing follows 6/8/12/16/24/32px steps (`gap-1.5`, `gap-2`, `gap-3`, `gap-4`, `gap-6`, `gap-8`; `px-6`, `px-8`, `py-4`). Panels breathe; controls are compact.
- **Centering:** The quote or verse occupies the visual center. On gameplay screens the HUD is a thin top band, the artifact is centered, and secondary information lives in a slim right sidebar.
- **Grid:** Desktop uses a main-content column plus a fixed-width sidebar (campaign hub, lobby, Verse Relay). The mission round uses a centered single column with a narrow collectible rail. Responsive breakpoints (`sm:`, `lg:`) collapse the sidebar beneath the main content on smaller screens.
- **Whitespace strategy:** Outer margins of at least `px-6` on desktop and `lg:px-8` on wide screens. Never fill the viewport edge to edge; the "library" framing depends on a visible margin.
- **Elevation without shadows:** Prefer stepping the surface color one level up over adding drop shadows. Reserve the single stronger shadow for the reveal/modal moment.
- **Accessibility:** Parchment on Ink Night is the baseline contrast pair; never place faded ink on an accent fill. All controls must be reachable by keyboard and expose a visible focus ring in Antique Gold.

## 6. Page patterns for the Atlas

*Added after the owner expanded the product into a philosophy resource. These patterns extend —
never replace — the tokens above.*

### Long-form article pages (thinkers & ideas)
- **Reading column:** a single measuring roughly 65 characters wide, centered with generous outer
  margins. Body text is Source Serif 4 at a relaxed line height; section headings are Playfair
  Display, smaller than the article title but clearly hierarchical.
- **Pull quotes:** Source Serif 4 italic, set off by a thin Antique Gold rule and extra vertical
  space. Never boxed like a card.
- **Definition cards & footnotes:** definition cards use a Reading Desk panel with a hairline
  Outline Quiet border; footnote markers are small Public Sans superscripts in Faded Ink.
- **Sticky sidebar:** At-a-glance card, related thinkers/ideas list, and a "Trace in the mind map"
  action. It stays visible while the article scrolls.
- **Locked deep blocks:** rendered as a recessed Deep Ink panel with a blurred preview and an
  explicit Antique Gold unlock action naming the scenario required. Locked content is never
  silently hidden, and the open summary above it always remains fully readable.
- **Source note panels:** caveated quote cards carry a small Reading Desk panel beneath the line
  explaining its status ("later formula", "translated from", "reported by"), with a footnote marker
  and a reference line, plus a small rights-status line for modern works (ADR-0013). A compact
  Verified attribution badge sits beside the quote. These are required by ADR-0012 and ADR-0013 and
  appear on every article, not only on flagged ones.
- **Spot-the-fake rounds:** share the answer-grid pattern but the prompt asks which line is not
  genuine. Each option carries a small source chip; the reveal strip is titled "The impostor" and
  explains why the line is spurious, with a source reference. The correct answer is a fabricated
  item that never appears in an article quote set.

### Interactive mind map
- **Canvas:** a full-bleed Deep Ink workspace with a subtle grid; edges are hairline Outline Quiet
  curves and never compete with node labels.
- **Node kinds:** distinguished by shape and border treatment as well as hue — thinkers are circular
  with a gold stroke, ideas are gently rounded squares in Soft Sand, schools are pill shapes in
  Powder Blue, and works are small diamonds. The selected node gains a gold ring; unconnected
  nodes recede to Faded Ink rather than disappearing.
- **Controls:** zoom/fit buttons are pill-shaped and float over the canvas; filters and search live
  in a fixed left panel; node detail appears in a fixed right panel with "Read full article" and
  "Open in campaign" actions.

### Central hub
- Two equal raised gateways — "The Game" and "The Atlas" — sit side by side, each a Reading Desk
  panel with a gold rule above its heading. A full-width recessed search field sits in the header.
  The featured philosopher card and "recently unlocked notes" strip use the same card geometry as
  feature tiles on the home screen.

### The Collage Desk (free creative mode)

A deliberately lighter surface, still unmistakably part of the same library.

- **Canvas:** a wide, recessed Deep Ink workspace with a subtle grid; it should feel like a desk
  cleared for arranging paper, not a game board. No score HUD, no timer ring.
- **Cards:** small rectangular Reading Desk panels with gently rounded corners and a whisper-soft
  shadow, slightly rotated at rest. Each carries a short phrase, an index chip in one corner and a
  small source chip in another. A dragged card lifts one surface step; connecting lines between
  cards are hairline Outline Quiet curves.
- **Deck & toolbar:** a face-down deck stack with a count badge in the left panel; pill-shaped
  toolbar actions in a single row above the canvas. Draw, Shuffle, Undo and Clear are quiet;
  Save and Export are the strongest actions.
- **Composition strip:** "Your line so far" is a horizontal row of removable slots directly beneath
  the canvas, with the assembled phrase in Source Serif 4. This is the readable output of the
  arrangement and must be an ordered list for screen readers.
- **Mobile:** a compact two-column canvas above a sticky horizontally scrolling card tray; filters
  become a chip sheet and Save/Export sit in a bottom action bar.
- **Sources panel:** on the finished composition, a compact list of every card's thinker or work
  with a small rights/status line, mirroring the article Source note pattern.

### Scenario screens
All **38 scenarios** reuse the mission-round pattern: compact HUD, centered artifact card, 2×2
answer grid, revealed feedback strip, hint/skip controls, progress dots, and a slim sidebar of
collectible chips. Only the artifact content, roster and chip labels change — Chinese,
Sanskrit-derived, Arabic/Persian, medieval Latin, vernacular and modern passage content all use the
same composition. Scenario HUDs may show a small period label beside the title (e.g. "500–900",
"1000–1400", "1900–2000"). Campaign hubs likewise reuse one expanded-card layout for all 12
campaigns; only the scenario rows and roster chips change.

### Geographic Map of Thought

The Atlas also has a geographic view, deliberately distinct from the concept graph.
A Map / Concept Graph switch sits above both so readers can move between "where" and "how ideas
connect".

- **Map surface:** country shapes use the dark surface scale with quiet Outline Quiet strokes;
  filled regions carry gentle Antique Gold tints proportional to their thinker count. Selected
  and hovered regions gain a stronger gold stroke. Context countries stay in Faded Ink tones.
- **Markers & popovers:** a selected place gets a gold ring and a small Reading Desk popover with
  the city name, a count, and two text actions — "Read the article" and "See in concept graph".
- **Panels:** era/school/region filters sit in a fixed left panel; a selected-place detail card sits
  in a fixed right panel. Both use the same card geometry and spacing as the atlas sidebar.
- **Caption:** the geographic view must state that modern borders are for orientation only.
- **Mobile:** the map fills the upper viewport, filters collapse into a chip sheet, and place detail
  appears as a bottom sheet with the same two actions.
- **Theming:** map colors come from the library's unified palette, set from these tokens — primary
  Antique Gold, background Deep Ink, labels Faded Ink, tooltip background Deep Ink with parchment
  text.
