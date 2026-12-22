import {
  ProgressRecordSchema,
  ProgressRecordV2Schema,
  migrateProgressV2toV3,
} from "./types";
import type { ProgressRecord } from "./types";

/**
 * Insurance against a cleared browser: the same backup discipline the Collage
 * Desk uses, applied to the whole progress record. The wrapper tag makes an
 * imported file self-describing before it is trusted.
 */
const BACKUP_TAG = "scholars-library-progress-backup";
const BACKUP_VERSION = 1;

export interface ProgressBackup {
  kind: typeof BACKUP_TAG;
  backupVersion: number;
  exportedAt: string;
  record: ProgressRecord;
}

export function exportProgressBackup(progress: ProgressRecord): string {
  const backup: ProgressBackup = {
    kind: BACKUP_TAG,
    backupVersion: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    record: ProgressRecordSchema.parse(progress),
  };
  return JSON.stringify(backup, null, 2);
}

/** Coerces an unknown stored/cloud value into the current record shape, migrating v2. */
export function parseProgressRecordValue(value: unknown): ProgressRecord | null {
  if (typeof value !== "object" || value === null) return null;
  const version = (value as { schemaVersion?: number }).schemaVersion;
  try {
    if (version === 3) return ProgressRecordSchema.parse(value);
    if (version === 2) return migrateProgressV2toV3(ProgressRecordV2Schema.parse(value));
    return null;
  } catch {
    return null;
  }
}

/** Returns null on anything that is not a well-formed backup of a valid record. */

export function parseProgressBackup(raw: string): ProgressRecord | null {
  try {
    const value = JSON.parse(raw);
    if (
      typeof value !== "object" ||
      value === null ||
      value.kind !== BACKUP_TAG ||
      typeof value.backupVersion !== "number" ||
      typeof value.record !== "object" ||
      value.record === null
    ) {
      return null;
    }
    const record = parseProgressRecordValue(value.record);
    return record;
  } catch {
    return null;
  }
}
