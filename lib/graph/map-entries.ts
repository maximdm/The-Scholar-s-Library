/**
 * Client-safe Map of Thought helpers: no filesystem, no content loader.
 * The server-side article mapping lives in `map-data.ts`.
 */

export interface MapEntry {
  country: string;
  slug: string;
  title: string;
  href: string;
  kind: string;
  era: string;
  region?: string;
  place?: string;
}

export interface MapDatum {
  value: number;
  tooltip: string;
  href: string;
}

/**
 * The vendored dataset (177 ids) omits small overseas territories, and the
 * library throws on an unknown scope id. Territories that are part of a
 * sovereign state in the dataset map to that parent for display purposes
 * (e.g. Fanon's Martinique folds into France); the article keeps its exact
 * ISO2 frontmatter — this is display normalisation only.
 */
export const COUNTRY_PARENT_OVERRIDES: Readonly<Record<string, string>> = {
  MQ: "FR", GP: "FR", GF: "FR", RE: "FR",
  GU: "US", VI: "US", AS: "US", MP: "US",
  GI: "GB", GG: "GB", IM: "GB", JE: "GB", SH: "GB",
  FO: "DK", AX: "FI",
};

export function normalizeCountryCode(country?: string | null): string {
  const code = (country ?? "").trim().toUpperCase();
  return COUNTRY_PARENT_OVERRIDES[code] ?? code;
}

/**
 * ADR-0011 / PLAN §4.5: country values are derived from article frontmatter, never
 * hand-written. `country` (ISO2) is orientation metadata only, not a historical claim.
 */
export function groupMapEntries(entries: MapEntry[]): Record<string, MapDatum> {
  const data: Record<string, MapDatum> = {};

  for (const entry of entries) {
    const code = normalizeCountryCode(entry.country);
    if (!code || code.length !== 2) continue;
    const previous = data[code];
    const value = (previous?.value ?? 0) + 1;
    data[code] = {
      value,
      tooltip: `${code}: ${value} ${value === 1 ? "entry" : "entries"} in the atlas`,
      href: previous?.href ?? entry.href,
    };
  }

  return data;
}

export function mapMaxValue(data: Record<string, MapDatum>): number {
  return Math.max(1, ...Object.values(data).map((d) => d.value));
}

export interface MapFilters {
  kind?: string;
  era?: string;
  query?: string;
  /** Frontmatter regions; empty means every region (map view presets). */
  regions?: string[];
}

export function filterMapEntries(entries: MapEntry[], filters: MapFilters): MapEntry[] {
  const needle = filters.query?.trim().toLowerCase() ?? "";
  return entries.filter(
    (entry) =>
      (!filters.kind || filters.kind === "all" || entry.kind === filters.kind) &&
      (!filters.era || filters.era === "all" || entry.era === filters.era) &&
      (!filters.regions?.length || (entry.region !== undefined && filters.regions.includes(entry.region))) &&
      (!needle ||
        entry.title.toLowerCase().includes(needle) ||
        entry.place?.toLowerCase().includes(needle) ||
        entry.country.toLowerCase().includes(needle)),
  );
}
