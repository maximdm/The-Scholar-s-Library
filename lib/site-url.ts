/** Canonical site origin for metadata, sitemap and share links. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const SITE_TITLE = "The Scholar's Library";
export const SITE_DESCRIPTION =
  "Games, an atlas and a collage desk for the history of philosophy — verified quotes, source criticism and long-form articles.";
