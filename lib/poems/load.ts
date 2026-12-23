import { PoemSchema, type Poem } from "./types";

/**
 * Dynamic imports keep each full text in its own chunk: the practice page only
 * downloads the work the reader picks.
 */
const loaders: Record<string, () => Promise<{ default: unknown }>> = {
  odyssey: () => import("@/content/poems/odyssey.json"),
  inferno: () => import("@/content/poems/inferno.json"),
  othello: () => import("@/content/poems/othello.json"),
  gilgamesh: () => import("@/content/poems/gilgamesh.json"),
  "eminescu-letter-iii": () => import("@/content/poems/eminescu-letter-iii.json"),
  "mahabharata-gita": () => import("@/content/poems/mahabharata-gita.json"),
  aeneid: () => import("@/content/poems/aeneid.json"),
  "tain-bo-cuailnge": () => import("@/content/poems/tain-bo-cuailnge.json"),
  beowulf: () => import("@/content/poems/beowulf.json"),
  "song-of-roland": () => import("@/content/poems/song-of-roland.json"),
  nibelungenlied: () => import("@/content/poems/nibelungenlied.json"),
  "paradise-lost": () => import("@/content/poems/paradise-lost.json"),
  iliad: () => import("@/content/poems/iliad.json"),
  metamorphoses: () => import("@/content/poems/metamorphoses.json"),
  miorita: () => import("@/content/poems/miorita.json"),
  shahnameh: () => import("@/content/poems/shahnameh.json"),
};

export async function loadPoem(id: string): Promise<Poem | null> {
  const loader = loaders[id];
  if (!loader) return null;
  const module = await loader();
  return PoemSchema.parse(module.default);
}
