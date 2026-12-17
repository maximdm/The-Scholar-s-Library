"use client";

import { WorldMap } from "@world-map/core/react";
import type { MapScope } from "@world-map/core";
import {
  ANTIQUE_GOLD,
  DEEP_INK,
  FADED_INK,
  GOLD_LEAF,
  PARCHMENT,
  READING_DESK,
  WOOD,
} from "@/lib/design/tokens";
import type { MapDatum } from "@/lib/graph/map-data";

/**
 * ADR-0011 / MAP_SPIKE.md §5: SVG renderer only, dark theme with the DESIGN.md gold seed.
 * The scope follows the countries that actually have atlas entries, so the map zooms to
 * something meaningful instead of showing the whole world nearly empty.
 */
const MEDITERRANEAN: MapScope = { type: "countries", ids: ["GR", "TR", "IT", "EG"] };

export function ThoughtMap({ data, maxValue }: { data: Record<string, MapDatum>; maxValue: number }) {
  const ids = Object.keys(data);
  const scope: MapScope = ids.length > 0 ? { type: "countries", ids } : MEDITERRANEAN;

  return (
    <div className="h-[380px] rounded-2xl bg-ink-deep p-2 outline outline-1 outline-outline-quiet sm:h-[480px]">
      <WorldMap
        mode="svg"
        scope={scope}
        fit="scope"
        context="world"
        theme="dark"
        themeColors={{
          primary: ANTIQUE_GOLD,
          background: "transparent",
          countryFill: READING_DESK,
          countryHoverFill: WOOD,
          selectedFill: GOLD_LEAF,
          selectedStroke: ANTIQUE_GOLD,
          labelFill: FADED_INK,
          tooltipBackground: PARCHMENT,
          tooltipColor: READING_DESK,
        }}
        data={data}
        colorScale={{ type: "linear", domain: [0, maxValue], range: [WOOD, GOLD_LEAF] }}
        tooltip
        legend={{ title: "Atlas entries" }}
        interactive={{ hover: true, select: true, keyboard: true, links: true }}
      />
    </div>
  );
}
