import * as SQLite from 'expo-sqlite';

import type {
  LocationRecord,
  LocationStore,
  NewLocationRecord,
  PendingCounts,
  RetryUpdate,
  SyncStatus,
} from './database.types';
import { runMigrations } from './migrations/migrations';
import { LOCATION_RECORDS_TABLE, type LocationRecordRow } from './schemas/location.schema';

/**
 * SQLite-backed implementation of `LocationStore` for Android and iOS.
 *
 * `expo-sqlite` was chosen over WatermelonDB because it is the SDK-58 first
 * party option (no extra native dependency, no Expo Go limitation) and the
 * access pattern here is a simple append-and-drain queue that does not need a
 * reactive ORM. Per `system-architecture.md` §12.2, only one local database
 * engine is introduced.
 */

const DATABASE_NAME = 'fleet-monitoring.db';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function openDatabase(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  // WAL improves concurrent read/write behaviour while locations are appended
  // during an in-flight synchronization pass.
  await db.execAsync('PRAGMA journal_mode = WAL');
  await runMigrations(db);
  return db;
}

function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  // Memoized so concurrent callers share one connection and migrations run once.
  databasePromise ??= openDatabase().catch((error: unknown) => {
    databasePromise = null;
    throw error;
  });
  return databasePromise;
}

const SELECT_COLUMNS = `
  id, user_id, vehicle_id, latitude, longitude, accuracy, speed, heading, altitude,
  recorded_at, created_at, sync_status, retry_count, last_attempt_at, next_attempt_at
`;

function toSyncStatus(value: string): SyncStatus {
  switch (value) {
    case 'pending':
    case 'syncing':
    case 'synced':
    case 'failed':
      return value;
    default:
      // The CHECK constraint makes this unreachable, but a corrupted row must
      // not crash the queue: treat it as retryable rather than dropping it.
      return 'pending';
  }
}

function mapRow(row: LocationRecordRow): LocationRecord {
  return {
    id: row.id,
    userId: row.user_id,
    vehicleId: row.vehicle_id,
    latitude: row.latitude,
    longitude: row.longitude,
    accuracy: row.accuracy,
    speed: row.speed,
    heading: row.heading,
    altitude: row.altitude,
    recordedAt: row.recorded_at,
    createdAt: row.created_at,
    syncStatus: toSyncStatus(row.sync_status),
    retryCount: row.retry_count,
    lastAttemptAt: row.last_attempt_at,
    nextAttemptAt: row.next_attempt_at,
  };
}

/** Builds `?, ?, ?` for an IN clause. Values stay bound, never interpolated. */
function placeholders(count: number): string {
  return new Array(count).fill('?').join(', ');
}

export const locationStore: LocationStore = {
  async initialize() {
    await getDatabase();
  },

  async insert(record: NewLocationRecord) {
    const db = await getDatabase();
    const createdAt = record.createdAt ?? new Date().toISOString();

    // `OR IGNORE` keeps capture idempotent: re-inserting a known id leaves the
    // existing row (and its sync state) untouched instead of resurrecting it.
    await db.runAsync(
      `INSERT OR IGNORE INTO ${LOCATION_RECORDS_TABLE}
         (id, user_id, vehicle_id, latitude, longitude, accuracy, speed, heading, altitude,
          recorded_at, created_at, sync_status, retry_count, last_attempt_at, next_attempt_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0, NULL, NULL)`,
      [
        record.id,
        record.userId,
        record.vehicleId,
        record.latitude,
        record.longitude,
        record.accuracy,
        record.speed,
        record.heading,
        record.altitude,
        record.recordedAt,
        createdAt,
      ]
    );
  },

  async claimBatch(userId: string, limit: number, now: string) {
    const db = await getDatabase();
    let claimed: LocationRecord[] = [];

    // Exclusive transaction: selecting and marking must be one atomic step so a
    // second pass cannot claim the same rows.
    await db.withExclusiveTransactionAsync(async (txn) => {
      const rows = await txn.getAllAsync<LocationRecordRow>(
        `SELECT ${SELECT_COLUMNS}
           FROM ${LOCATION_RECORDS_TABLE}
          WHERE user_id = ?
            AND sync_status = 'pending'
            AND (next_attempt_at IS NULL OR next_attempt_at <= ?)
          ORDER BY recorded_at ASC, created_at ASC, id ASC
          LIMIT ?`,
        [userId, now, limit]
      );

      if (rows.length === 0) {
        return;
      }

      const ids = rows.map((row) => row.id);

      await txn.runAsync(
        `UPDATE ${LOCATION_RECORDS_TABLE}
            SET sync_status = 'syncing', last_attempt_at = ?
          WHERE id IN (${placeholders(ids.length)})`,
        [now, ...ids]
      );

      claimed = rows.map((row) => ({
        ...mapRow(row),
        syncStatus: 'syncing' as const,
        lastAttemptAt: now,
      }));
    });

    return claimed;
  },

  async markSynced(ids: readonly string[], now: string) {
    if (ids.length === 0) return;

    const db = await getDatabase();
    await db.runAsync(
      `UPDATE ${LOCATION_RECORDS_TABLE}
          SET sync_status = 'synced', last_attempt_at = ?, next_attempt_at = NULL
        WHERE id IN (${placeholders(ids.length)})`,
      [now, ...ids]
    );
  },

  async markRetryable(updates: readonly RetryUpdate[], now: string) {
    if (updates.length === 0) return;

    const db = await getDatabase();

    await db.withExclusiveTransactionAsync(async (txn) => {
      for (const update of updates) {
        await txn.runAsync(
          `UPDATE ${LOCATION_RECORDS_TABLE}
              SET sync_status = ?, retry_count = ?, last_attempt_at = ?, next_attempt_at = ?
            WHERE id = ?`,
          [update.syncStatus, update.retryCount, now, update.nextAttemptAt, update.id]
        );
      }
    });
  },

  async releaseStuckSyncing() {
    const db = await getDatabase();
    // A record can only be `syncing` while a pass is in flight. At startup no
    // pass is running, so anything still marked `syncing` was interrupted and
    // must become eligible again — the attempt counter is deliberately left
    // alone because no backend verdict was ever received.
    const result = await db.runAsync(
      `UPDATE ${LOCATION_RECORDS_TABLE}
          SET sync_status = 'pending', next_attempt_at = NULL
        WHERE sync_status = 'syncing'`
    );
    return result.changes;
  },

  async retryFailed(userId: string) {
    const db = await getDatabase();
    const result = await db.runAsync(
      `UPDATE ${LOCATION_RECORDS_TABLE}
          SET sync_status = 'pending', retry_count = 0, next_attempt_at = NULL
        WHERE user_id = ? AND sync_status = 'failed'`,
      [userId]
    );
    return result.changes;
  },

  async counts(userId: string) {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{ sync_status: string; total: number }>(
      `SELECT sync_status, COUNT(*) AS total
         FROM ${LOCATION_RECORDS_TABLE}
        WHERE user_id = ?
        GROUP BY sync_status`,
      [userId]
    );

    const counts: PendingCounts = { pending: 0, syncing: 0, synced: 0, failed: 0 };

    for (const row of rows) {
      counts[toSyncStatus(row.sync_status)] = row.total;
    }

    return counts;
  },

  async listRecent(userId: string, vehicleId: string | null, limit: number) {
    const db = await getDatabase();

    const rows = vehicleId
      ? await db.getAllAsync<LocationRecordRow>(
          `SELECT ${SELECT_COLUMNS}
             FROM ${LOCATION_RECORDS_TABLE}
            WHERE user_id = ? AND vehicle_id = ?
            ORDER BY recorded_at DESC, created_at DESC, id DESC
            LIMIT ?`,
          [userId, vehicleId, limit]
        )
      : await db.getAllAsync<LocationRecordRow>(
          `SELECT ${SELECT_COLUMNS}
             FROM ${LOCATION_RECORDS_TABLE}
            WHERE user_id = ?
            ORDER BY recorded_at DESC, created_at DESC, id DESC
            LIMIT ?`,
          [userId, limit]
        );

    return rows.map(mapRow);
  },

  async deleteSyncedBefore(cutoff: string) {
    const db = await getDatabase();
    // The status filter is the safety net required by §12.10: only acknowledged
    // records are ever removed.
    const result = await db.runAsync(
      `DELETE FROM ${LOCATION_RECORDS_TABLE}
        WHERE sync_status = 'synced' AND created_at < ?`,
      [cutoff]
    );
    return result.changes;
  },
};
