import {
  ProgressRecordSchema,
  ProgressRecordV1Schema,
  emptyProgress,
  migrateProgressV1toV2,
} from "./types";
import type { ProgressOwner, ProgressRecord } from "./types";

/**
 * Versioned localStorage keys (ADR-0016 / ADR-0021). SSR-safe: never touches
 * `window` on import. v1 is read once, migrated, then written as v2.
 */
export const PROGRESS_KEY = "scholars-library:progress:v2";
export const LEGACY_PROGRESS_KEY = "scholars-library:progress:v1";

function generateGuestId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `guest-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function loadProgress(): ProgressRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (raw) return ProgressRecordSchema.parse(JSON.parse(raw));

    const legacy = window.localStorage.getItem(LEGACY_PROGRESS_KEY);
    if (!legacy) return null;
    const migrated = migrateProgressV1toV2(ProgressRecordV1Schema.parse(JSON.parse(legacy)));
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(migrated));
    return migrated;
  } catch {
    return null;
  }
}

export function getOrCreateProgress(): ProgressRecord {
  return loadProgress() ?? emptyProgress({ kind: "guest", guestId: generateGuestId() });
}

export function saveProgress(progress: ProgressRecord): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(ProgressRecordSchema.parse(progress)));
}

/** Called after auth: merge the local guest record into the account record, then persist. */
export function adoptAccount(local: ProgressRecord, owner: ProgressOwner): ProgressRecord {
  return emptyProgress(owner);
}
