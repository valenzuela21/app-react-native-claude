/**
 * Schema definition for locally captured GPS records.
 *
 * Ordering guarantee: queries sort by `recorded_at, created_at, id` rather than
 * by `rowid`. SQLite may reuse a rowid after a delete, and the retention policy
 * does delete old synced rows, so rowid is not a dependable sequence.
 */

export const LOCATION_RECORDS_TABLE = 'location_records';

/** Row shape as stored by SQLite, before mapping to `LocationRecord`. */
export interface LocationRecordRow {
  id: string;
  user_id: string;
  vehicle_id: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  speed: number | null;
  heading: number | null;
  altitude: number | null;
  recorded_at: string;
  created_at: string;
  sync_status: string;
  retry_count: number;
  last_attempt_at: string | null;
  next_attempt_at: string | null;
}

export const CREATE_LOCATION_RECORDS_TABLE = `
CREATE TABLE IF NOT EXISTS ${LOCATION_RECORDS_TABLE} (
  id              TEXT PRIMARY KEY NOT NULL,
  user_id         TEXT NOT NULL,
  vehicle_id      TEXT NOT NULL,
  latitude        REAL NOT NULL,
  longitude       REAL NOT NULL,
  accuracy        REAL,
  speed           REAL,
  heading         REAL,
  altitude        REAL,
  recorded_at     TEXT NOT NULL,
  created_at      TEXT NOT NULL,
  sync_status     TEXT NOT NULL CHECK (sync_status IN ('pending', 'syncing', 'synced', 'failed')),
  retry_count     INTEGER NOT NULL DEFAULT 0,
  last_attempt_at TEXT,
  next_attempt_at TEXT
);
`;

/** Drives the "claim next batch" query, including the backoff deadline filter. */
export const CREATE_SYNC_STATUS_INDEX = `
CREATE INDEX IF NOT EXISTS idx_location_records_sync
  ON ${LOCATION_RECORDS_TABLE} (user_id, sync_status, next_attempt_at, recorded_at);
`;

/** Drives the trip history query. */
export const CREATE_VEHICLE_INDEX = `
CREATE INDEX IF NOT EXISTS idx_location_records_vehicle
  ON ${LOCATION_RECORDS_TABLE} (user_id, vehicle_id, recorded_at DESC);
`;

/** Drives retention cleanup. */
export const CREATE_RETENTION_INDEX = `
CREATE INDEX IF NOT EXISTS idx_location_records_retention
  ON ${LOCATION_RECORDS_TABLE} (sync_status, created_at);
`;
