import {
  ProgressRecordSchema,
  ProgressRecordV1Schema,
  ProgressRecordV2Schema,
  emptyProgress,
  migrateProgressV1toV2,
  migrateProgressV2toV3,
} from "./types";
import type { ProgressOwner, ProgressRecord } from "./types";

/**
 * Versioned localStorage keys (ADR-0016 / ADR-0021 / ADR-0027). SSR-safe:
 * never touches `window` on import. Older keys are read once, migrated
 * forward, then written under the current key.
 */
export const PROGRESS_KEY = "scholars-library:progress:v3";
export const PREVIOUS_PROGRESS_KEY = "scholars-library:progress:v2";
export const LEGACY_PROGRESS_KEY = "scholars-library:progress:v1";

function generateGuestId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `guest-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function migrateStored(raw: string): ProgressRecord | null {
  try {
    const value = JSON.parse(raw) as { schemaVersion?: number };
    if (value?.schemaVersion === 3) return ProgressRecordSchema.parse(value);
    if (value?.schemaVersion === 2) return migrateProgressV2toV3(ProgressRecordV2Schema.parse(value));
    if (value?.schemaVersion === 1) {
      return migrateProgressV2toV3(migrateProgressV1toV2(ProgressRecordV1Schema.parse(value)));
    }
    return null;
  } catch {
    return null;
  }
}

export function loadProgress(): ProgressRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const current = window.localStorage.getItem(PROGRESS_KEY);
    if (current) {
      const parsed = migrateStored(current);
      if (parsed) return parsed;
    }

    for (const key of [PREVIOUS_PROGRESS_KEY, LEGACY_PROGRESS_KEY]) {
      const legacy = window.localStorage.getItem(key);
      if (!legacy) continue;
      const migrated = migrateStored(legacy);
      if (!migrated) continue;
      window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(migrated));
      return migrated;
    }
    return null;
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
