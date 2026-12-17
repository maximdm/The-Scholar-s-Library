<!-- Generated from docs/THIRD_PARTY_NOTICES.md by scripts/sync-notices.mjs. Do not edit. -->

# Third-party notices

This file must be included with any public build of The Scholar's Library.

## @world-map/core (geographic Atlas map)

- Source: https://github.com/countBreadedDice/world_map
- License: MIT — Copyright (c) 2026 World Map contributors
- Used for: the geographic "Map of Thought" page (`app/atlas/map`), SVG renderer.
- The full MIT license text is reproduced in the vendored copy at `vendor/world-map/LICENSE`.

### Geographic geometry

- Derived from `world-atlas` (`countries-110m.json`), which redistributes Natural Earth Admin 0
  country boundaries, Natural Earth version 4.1.0.
- Natural Earth data is public domain: https://www.naturalearthdata.com/about/terms-of-use/
- `world-atlas`: ISC license, copyright 2013–2019 Michael Bostock.
  https://github.com/topojson/world-atlas

### Country metadata

- Country names, ISO codes, regions and subregions are derived from `world-countries`:
  https://github.com/mledoze/countries
- Database license: Open Data Commons Open Database License (ODbL) 1.0.
  https://opendatacommons.org/licenses/odbl/1-0/

The map follows its source datasets. Country boundaries, disputed areas and naming do not represent
an endorsement or geopolitical position by this project. The geographic view uses modern borders
for orientation only; it is not a reconstruction of historical boundaries.

## Modern works (campaign set #3)

Most 19th–21st century philosophical and literary texts are **copyrighted**. Per ADR-0013:

- No copyrighted passage is reproduced in a Verse Relay passage pack; only `public-domain` or
  `cleared` texts are eligible, with edition and translation year recorded.
- Atlas articles may contain short cited excerpts for commentary, classified as
  `excerpt-with-citation`, with source and rights status shown in the Source note panel.
- `restricted` items are referenced by title only and never enter a game pool.

If any modern text is licensed or cleared for reproduction in the future, its title, author,
rights holder, licence terms and attribution must be added here before shipping.
