import { z } from "zod";
import type { PlacedCard, Zone } from "./state";
import type { CollageFilters } from "./shuffle";

/** Versioned localStorage key (ADR-0014). SSR-safe: never touches window on import. */
export const COLLAGE_KEY = "scholars-library:collage:v1";
/** Working-draft key: the desk survives a reload without becoming a saved collage. */
export const COLLAGE_DRAFT_KEY = "scholars-library:collage:draft:v1";

const PlacedCardSchema = z.object({
  cardId: z.string(),
  x: z.number(),
  y: z.number(),
  rotation: z.number(),
});

const FiltersSchema = z.object({
  era: z.string().optional(),
  school: z.string().optional(),
  kind: z.string().optional(),
  excludeEra: z.string().optional(),
  excludeSchool: z.string().optional(),
  excludeKind: z.string().optional(),
});

const ZoneSchema = z.object({
  id: z.string().min(1),
  label: z.string(),
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
});

export const SavedCollageSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  placed: z.array(PlacedCardSchema).default([]),
  line: z.array(z.string()).default([]),
  // Optional so collages saved before this field existed still load.
  seed: z.number().int().optional(),
  order: z.array(z.string()).optional(),
  hand: z.array(z.string()).optional(),
  zones: z.array(ZoneSchema).default([]),
  createdAt: z.string().min(1),
});

export const CollageDraftSchema = z.object({
  title: z.string().min(1),
  placed: z.array(PlacedCardSchema).default([]),
  line: z.array(z.string()).default([]),
  seed: z.number().int().optional(),
  order: z.array(z.string()).optional(),
  hand: z.array(z.string()).optional(),
  filters: FiltersSchema.default({}),
  zones: z.array(ZoneSchema).default([]),
  activeCollageId: z.string().optional(),
});

export type SavedCollage = z.infer<typeof SavedCollageSchema>;
export type CollageDraft = z.infer<typeof CollageDraftSchema>;

function readAll(): SavedCollage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(COLLAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((c) => SavedCollageSchema.parse(c));
  } catch {
    return [];
  }
}

function writeAll(collages: SavedCollage[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(COLLAGE_KEY, JSON.stringify(collages));
}

export function loadCollages(): SavedCollage[] {
  return readAll().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getCollage(id: string): SavedCollage | null {
  return readAll().find((c) => c.id === id) ?? null;
}

export function saveCollage(input: {
  title: string;
  placed: PlacedCard[];
  line: string[];
  id?: string;
  seed?: number;
  order?: string[];
  hand?: string[];
  zones?: Zone[];
}): SavedCollage {
  const all = readAll();
  const id = input.id ?? (typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `collage-${Date.now()}`);
  const existing = all.find((c) => c.id === id);
  const collage = SavedCollageSchema.parse({
    id,
    title: input.title.trim() || "Untitled thought",
    placed: input.placed,
    line: input.line,
    seed: input.seed ?? existing?.seed,
    order: input.order ?? existing?.order,
    hand: input.hand ?? existing?.hand,
    zones: input.zones ?? existing?.zones ?? [],
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  });
  writeAll([...all.filter((c) => c.id !== id), collage]);
  return collage;
}

export function deleteCollage(id: string): void {
  writeAll(readAll().filter((c) => c.id !== id));
}

export function renameCollage(id: string, title: string): SavedCollage | null {
  const all = readAll();
  const existing = all.find((c) => c.id === id);
  if (!existing) return null;
  const renamed = SavedCollageSchema.parse({ ...existing, title: title.trim() || "Untitled thought" });
  writeAll(all.map((c) => (c.id === id ? renamed : c)));
  return renamed;
}

/** Local JSON backup: the only copy of a collage may be this browser, so let users carry it out. */
export function exportBackup(): string {
  return JSON.stringify({ version: 1, collages: readAll() }, null, 2);
}

/** Merge a backup back in by id; returns how many collages were read. */
export function importBackup(json: string): number {
  const parsed = JSON.parse(json) as unknown;
  const list = Array.isArray(parsed)
    ? parsed
    : (parsed as { collages?: unknown })?.collages;
  if (!Array.isArray(list)) throw new Error("Unrecognised collage backup");
  const collages = list.map((item) => SavedCollageSchema.parse(item));
  const byId = new Map(readAll().map((c) => [c.id, c]));
  for (const collage of collages) byId.set(collage.id, collage);
  writeAll(Array.from(byId.values()));
  return collages.length;
}

/** Best-effort working draft: a full or unavailable localStorage never breaks the desk. */
export function loadDraft(): CollageDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(COLLAGE_DRAFT_KEY);
    if (!raw) return null;
    return CollageDraftSchema.parse(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveDraft(input: {
  title: string;
  placed: PlacedCard[];
  line: string[];
  seed?: number;
  order?: string[];
  hand?: string[];
  filters?: CollageFilters;
  zones?: Zone[];
  activeCollageId?: string;
}): void {
  if (typeof window === "undefined") return;
  if (input.placed.length === 0 && input.line.length === 0 && (input.hand?.length ?? 0) === 0) {
    clearDraft();
    return;
  }
  try {
    const draft = CollageDraftSchema.parse({
      ...input,
      title: input.title.trim() || "Untitled thought",
      filters: input.filters ?? {},
    });
    window.localStorage.setItem(COLLAGE_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Storage full or unavailable: the draft is a convenience, not a guarantee.
  }
}

export function clearDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(COLLAGE_DRAFT_KEY);
  } catch {
    // ignore
  }
}
