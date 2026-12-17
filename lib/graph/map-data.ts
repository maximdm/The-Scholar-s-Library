import { sectionHref } from "@/lib/content/loader";
import type { LoadedArticle } from "@/lib/content/loader";

export interface MapDatum {
  value: number;
  tooltip: string;
  href: string;
}

/**
 * ADR-0011 / PLAN §4.5: country values are derived from article frontmatter, never
 * hand-written. `country` (ISO2) is orientation metadata only, not a historical claim.
 */
export function buildMapData(articles: LoadedArticle[]): Record<string, MapDatum> {
  const data: Record<string, MapDatum> = {};

  for (const article of articles) {
    const code = article.frontmatter.country?.toUpperCase();
    if (!code || code.length !== 2) continue;
    const previous = data[code];
    const value = (previous?.value ?? 0) + 1;
    data[code] = {
      value,
      tooltip: `${code}: ${value} ${value === 1 ? "entry" : "entries"} in the atlas`,
      href: previous?.href ?? sectionHref(article),
    };
  }

  return data;
}

export function mapMaxValue(data: Record<string, MapDatum>): number {
  return Math.max(1, ...Object.values(data).map((d) => d.value));
}
