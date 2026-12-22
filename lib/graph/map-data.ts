import { sectionHref } from "@/lib/content/loader";
import type { LoadedArticle } from "@/lib/content/loader";
import { groupMapEntries, normalizeCountryCode } from "./map-entries";
import type { MapDatum, MapEntry } from "./map-entries";

export type { MapDatum, MapEntry } from "./map-entries";

export function toMapEntry(article: LoadedArticle): MapEntry | null {
  const country = normalizeCountryCode(article.frontmatter.country);
  if (country.length !== 2) return null;
  return {
    country,
    slug: article.frontmatter.slug,
    title: article.frontmatter.title,
    href: sectionHref(article),
    kind: article.frontmatter.kind,
    era: article.frontmatter.era,
    region: article.frontmatter.region,
    place: article.frontmatter.place,
  };
}

export function buildMapData(articles: LoadedArticle[]): Record<string, MapDatum> {
  return groupMapEntries(articles.map(toMapEntry).filter((entry): entry is MapEntry => entry !== null));
}
