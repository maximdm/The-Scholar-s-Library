"use client";

import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { WorldMap } from "@world-map/core/react";
import { manifest } from "@world-map/core";
import type { MapScope } from "@world-map/core";
import {
  ANTIQUE_GOLD,
  FADED_INK,
  GOLD_LEAF,
  PARCHMENT,
  READING_DESK,
  WOOD,
} from "@/lib/design/tokens";
import { filterMapEntries, groupMapEntries, mapMaxValue } from "@/lib/graph/map-entries";
import type { MapEntry } from "@/lib/graph/map-entries";

/**
 * ADR-0011 / MAP_SPIKE.md §5: SVG renderer only, dark theme with the DESIGN.md gold seed.
 * The scope follows the countries that actually have atlas entries, so the map zooms to
 * something meaningful instead of showing the whole world nearly empty.
 */
const MEDITERRANEAN: MapScope = { type: "countries", ids: ["GR", "TR", "IT", "EG"] };

/** The vendored library throws on unknown scope ids; never hand it one. */
const SUPPORTED_COUNTRY_IDS = new Set(manifest.map((country) => country.id));

/** Keeps a map-library failure inside the map panel instead of blanking the page. */
class WorldMapErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="flex h-full min-h-[320px] items-center justify-center p-6 text-center">
        <p className="max-w-sm font-body text-sm leading-relaxed text-faded">
          The map itself failed to load, but every entry is still listed beside it — pick a
          place from the list, or clear the filters and try again.
        </p>
      </div>
    );
  }
}
const KINDS = ["all", "thinker", "idea", "school", "work"] as const;

/** PLAN §4.5: view presets driven by frontmatter `region`, never hand-written country lists. */
const PRESETS: { id: string; label: string; regions: string[] }[] = [
  { id: "all", label: "All", regions: [] },
  { id: "mediterranean", label: "Mediterranean", regions: ["mediterranean"] },
  { id: "asia", label: "Asia", regions: ["china", "india", "persia", "central-asia", "islamic-golden-age"] },
  { id: "europe", label: "Europe", regions: ["europe"] },
];

function countryName(code: string): string {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function ThoughtMap({ entries }: { entries: MapEntry[] }) {
  const [kind, setKind] = useState<(typeof KINDS)[number]>("all");
  const [era, setEra] = useState("all");
  const [preset, setPreset] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const listRef = useRef<HTMLElement | null>(null);
  const pressRef = useRef<{ pointerId: number; x: number; y: number } | null>(null);

  /**
   * The map library captures the pointer on the SVG at pointer-down so that
   * panning works. In browsers that retargets the follow-up `click` to the SVG,
   * so the country path never receives it. Resolve the country under the cursor
   * on pointer-up instead, and ignore presses that were actually drags.
   */
  function onMapPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    pressRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function onMapPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    const press = pressRef.current;
    pressRef.current = null;
    if (!press || press.pointerId !== event.pointerId) return;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 4) return;
    if (typeof document.elementFromPoint !== "function") return;
    const element = document.elementFromPoint(event.clientX, event.clientY);
    const country = element?.closest<SVGElement>("[data-country-id]")?.dataset.countryId;
    if (!country || !safeData[country]) return;
    setSelectedCountry((current) => (current === country ? null : country));
    revealList();
  }

  function revealList() {
    const element = listRef.current;
    if (!element || typeof element.scrollIntoView !== "function") return;
    const reduceMotion =
      typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    element.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
  }

  const eras = useMemo(
    () => Array.from(new Set(entries.map((entry) => entry.era))).sort(),
    [entries],
  );

  const filtered = useMemo(() => {
    const regions = PRESETS.find((option) => option.id === preset)?.regions ?? [];
    return filterMapEntries(entries, { kind, era, query, regions });
  }, [entries, kind, era, query, preset]);

  const data = useMemo(() => groupMapEntries(filtered), [filtered]);
  const safeData = useMemo(
    () => Object.fromEntries(Object.entries(data).filter(([code]) => SUPPORTED_COUNTRY_IDS.has(code))),
    [data],
  );
  const maxValue = mapMaxValue(safeData);
  const countryIds = Object.keys(safeData);

  const grouped = useMemo(() => {
    const groups = new Map<string, MapEntry[]>();
    for (const entry of filtered) {
      const list = groups.get(entry.country) ?? [];
      list.push(entry);
      groups.set(entry.country, list);
    }
    return Array.from(groups.entries()).sort(
      (a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]),
    );
  }, [filtered]);

  useEffect(() => {
    if (selectedCountry && !safeData[selectedCountry]) setSelectedCountry(null);
  }, [selectedCountry, safeData]);

  const selectedEntries = selectedCountry
    ? (grouped.find(([code]) => code === selectedCountry)?.[1] ?? [])
    : [];
  const scope: MapScope =
    countryIds.length > 0 ? { type: "countries", ids: countryIds } : MEDITERRANEAN;

  const selectClass =
    "rounded-full bg-wood px-3 py-1 font-label text-xs text-faded outline outline-1 outline-outline-quiet hover:text-gold focus-visible:text-gold";

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Map view preset">
            {PRESETS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setPreset(option.id)}
                aria-pressed={preset === option.id}
                className={`rounded-full px-3 py-1 font-label text-xs transition-colors ${
                  preset === option.id
                    ? "bg-gold text-ink-on-gold"
                    : "bg-wood text-faded hover:text-gold"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter entries by kind">
            {KINDS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setKind(option)}
                aria-pressed={kind === option}
                className={`rounded-full px-3 py-1 font-label text-xs capitalize transition-colors ${
                  kind === option ? "bg-gold-leaf text-ink-on-gold" : "bg-wood text-faded hover:text-gold"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-1.5 font-label text-xs text-outline">
            Era
            <select
              value={era}
              onChange={(event) => setEra(event.target.value)}
              className={selectClass}
              aria-label="Filter by era"
            >
              <option value="all">All eras</option>
              {eras.map((option) => (
                <option key={option} value={option}>{option.replace(/-/g, " ")}</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-1.5 font-label text-xs text-outline">
            <span className="sr-only">Search entries</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search entries…"
              aria-label="Search entries"
              className="w-40 rounded-full bg-wood px-3 py-1 font-label text-xs text-parchment outline outline-1 outline-outline-quiet placeholder:text-outline focus-visible:text-gold sm:w-48"
            />
          </label>
        </div>

        <div
          className="h-[380px] rounded-2xl bg-ink-deep p-2 outline outline-1 outline-outline-quiet sm:h-[480px]"
          onPointerDown={onMapPointerDown}
          onPointerUp={onMapPointerUp}
        >
          <WorldMapErrorBoundary>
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
              labelHalo: READING_DESK,
              tooltipBackground: PARCHMENT,
              tooltipColor: READING_DESK,
            }}
            data={safeData}
            colorScale={{ type: "linear", domain: [0, maxValue], range: [WOOD, GOLD_LEAF] }}
            tooltip
            legend={{ title: "Atlas entries" }}
            labels={{ minWidth: 36, fill: FADED_INK, fontSize: 11 }}
            selectedIds={selectedCountry ? [selectedCountry] : []}
            onSelectionChange={(ids) => {
              const next = ids[0] ?? null;
              if (next && safeData[next]) {
                setSelectedCountry(next);
                revealList();
              } else {
                setSelectedCountry(null);
              }
            }}
            interactive={{
              hover: true,
              select: true,
              multiSelect: false,
              zoom: true,
              pan: true,
              keyboard: true,
              links: false,
            }}
            ariaLabel={`Map of Thought with ${countryIds.length} regions and ${filtered.length} entries`}
            />
          </WorldMapErrorBoundary>
        </div>
        <p className="font-label text-[11px] text-outline" aria-live="polite">
          {countryIds.length} regions · {filtered.length} of {entries.length} entries · scroll to
          zoom, drag to pan, click a country
        </p>
      </div>

      <aside ref={listRef} aria-label="Entry list" className="card p-5">
        {selectedCountry ? (
          <>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-label text-[11px] uppercase tracking-wider text-gold">Selected region</p>
                <h2 className="mt-1 font-headline text-xl">{countryName(selectedCountry)}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCountry(null)}
                className="rounded-full bg-wood px-2.5 py-1 font-label text-[11px] text-faded hover:text-gold"
              >
                All countries
              </button>
            </div>
            <p className="mt-1 font-label text-xs text-outline">
              {selectedEntries.length} {selectedEntries.length === 1 ? "entry" : "entries"} · {selectedCountry}
            </p>
            <ul className="mt-3 space-y-2">
              {selectedEntries.map((entry) => (
                <li key={entry.slug}>
                  <Link href={entry.href} className="font-body text-sm text-parchment hover:text-gold">
                    {entry.title}
                  </Link>
                  <p className="font-label text-[11px] uppercase tracking-wider text-outline">
                    {entry.kind}
                    {entry.place ? ` · ${entry.place}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <p className="font-label text-[11px] uppercase tracking-wider text-gold">Places in the atlas</p>
            <ul className="mt-3 space-y-1.5">
              {grouped.map(([code, list]) => (
                <li key={code}>
                  <button
                    type="button"
                    onClick={() => setSelectedCountry(code)}
                    className="flex w-full items-baseline justify-between gap-3 rounded-md px-1 py-0.5 text-left hover:bg-wood"
                  >
                    <span className="font-body text-sm text-parchment">{countryName(code)}</span>
                    <span className="shrink-0 font-label text-[11px] uppercase tracking-wider text-outline">
                      {list.length}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {grouped.length === 0 && (
              <p className="mt-2 font-body text-sm text-faded">No entries match these filters.</p>
            )}
            <p className="mt-4 font-label text-xs text-outline">
              {countryIds.length} regions · {filtered.length} entries located
            </p>
          </>
        )}
      </aside>
    </div>
  );
}
