import { z } from "zod";
import type { PlacedCard } from "./state";

/** Versioned localStorage key (ADR-0014). SSR-safe: never touches window on import. */
export const COLLAGE_KEY = "scholars-library:collage:v1";

export const SavedCollageSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  placed: z.array(z.object({
    cardId: z.string(), x: z.number(), y: z.number(), rotation: z.number(),
  })).default([]),
  line: z.array(z.string()).default([]),
  // Optional so collages saved before this field existed still load.
  seed: z.number().int().optional(),
  order: z.array(z.string()).optional(),
  hand: z.array(z.string()).optional(),
  createdAt: z.string().min(1),
});

export type SavedCollage = z.infer<typeof SavedCollageSchema>;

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
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  });
  writeAll([...all.filter((c) => c.id !== id), collage]);
  return collage;
}

export function deleteCollage(id: string): void {
  writeAll(readAll().filter((c) => c.id !== id));
}
