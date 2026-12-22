import type { DistractorMode } from "@/lib/content/types";

export interface ScenarioPathOptions {
  mode?: DistractorMode;
  timed?: boolean;
  seed?: string;
}

/** Sanitises a user-supplied draw seed from a shared link. */
export function sanitizeSeed(raw: string | string[] | undefined | null): string | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return undefined;
  const trimmed = value.trim();
  return /^[A-Za-z0-9_-]{1,64}$/.test(trimmed) ? trimmed : undefined;
}

/**
 * Canonical scenario URL carrying its draw seed and settings, so a shared
 * link deals the recipient the same subset of the pool (friend challenge).
 */
export function buildScenarioPath(scenarioId: string, options: ScenarioPathOptions = {}): string {
  const params = new URLSearchParams();
  if (options.mode) params.set("mode", options.mode);
  if (options.timed === false) params.set("timed", "0");
  const seed = sanitizeSeed(options.seed);
  if (seed) params.set("seed", seed);
  const query = params.toString();
  return `/campaign/${scenarioId}${query ? `?${query}` : ""}`;
}
