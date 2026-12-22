import type { MetadataRoute } from "next";
import { loadAllArticles, sectionHref } from "@/lib/content/loader";
import { scenarios } from "@/lib/campaign/registry";
import { allQuotes } from "@/content/quotes";
import { SITE_URL } from "@/lib/site-url";

/** Sitemap covering the static surfaces, every scenario, article and quote card. */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const staticPaths = [
    "/",
    "/daily",
    "/cabinet",
    "/review",
    "/campaign",
    "/campaign/poems",
    "/atlas",
    "/atlas/mind-map",
    "/atlas/map",
    "/multiplayer",
    "/multiplayer/verses",
    "/collage",
    "/classroom",
  ];
  const entries: MetadataRoute.Sitemap = staticPaths.map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
  }));

  for (const scenario of scenarios) {
    entries.push({ url: `${SITE_URL}/campaign/${scenario.id}`, lastModified: now });
  }

  for (const article of loadAllArticles()) {
    entries.push({
      url: `${SITE_URL}${sectionHref(article)}`,
      lastModified: new Date(article.frontmatter.reviewedAt),
    });
  }

  for (const quote of allQuotes) {
    entries.push({
      url: `${SITE_URL}/quotes/${quote.id}`,
      lastModified: new Date(quote.reviewedAt),
    });
  }

  return entries;
}
