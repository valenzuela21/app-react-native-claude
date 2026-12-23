import type {
  LocationRecord,
  LocationStore,
  NewLocationRecord,
  PendingCounts,
  RetryUpdate,
} from './database.types';

/**
 * In-memory implementation of `LocationStore` for web.
 *
 * Why not SQLite here: `expo-sqlite` does run on web, but only through a
 * WebAssembly build that requires `assetExts` changes plus `Cross-Origin-*`
 * headers for `SharedArrayBuffer`. This project renders web with
 * `web.output: "server"`, so that would add cross-origin isolation constraints
 * to every server-rendered route for a surface that is not the product target —
 * the fleet client is a mobile app and web is a convenience preview.
 *
 * This is not a second database engine: it is a null-object adapter for the same
 * port, so the capture and synchronization pipelines are exercised identically
 * on web without claiming durability they do not have. It is SSR-safe because it
 * touches no browser globals.
 *
 * Consequence to keep in mind: web records do not survive a reload. Durable
 * offline capture is an Android/iOS capability in this MVP.
 */

const records = new Map<string, LocationRecord>();

function byCaptureOrderAsc(a: LocationRecord, b: LocationRecord): number {
  return (
    a.recordedAt.localeCompare(b.recordedAt) ||
    a.createdAt.localeCompare(b.createdAt) ||
    a.id.localeCompare(b.id)
  );
}

export const locationStore: LocationStore = {
  async initialize() {
    // Nothing to open or migrate.
  },

  async insert(record: NewLocationRecord) {
    if (records.has(record.id)) {
      return;
    }

    records.set(record.id, {
      ...record,
      createdAt: record.createdAt ?? new Date().toISOString(),
      syncStatus: 'pending',
      retryCount: 0,
      lastAttemptAt: null,
      nextAttemptAt: null,
    });
  },

  async claimBatch(userId: string, limit: number, now: string) {
    const eligible = [...records.values()]
      .filter(
        (record) =>
          record.userId === userId &&
          record.syncStatus === 'pending' &&
          (record.nextAttemptAt === null || record.nextAttemptAt <= now)
      )
      .sort(byCaptureOrderAsc)
      .slice(0, limit);

    return eligible.map((record) => {
      const claimed: LocationRecord = { ...record, syncStatus: 'syncing', lastAttemptAt: now };
      records.set(claimed.id, claimed);
      return claimed;
    });
  },

  async markSynced(ids: readonly string[], now: string) {
    for (const id of ids) {
      const record = records.get(id);
      if (!record) continue;
      records.set(id, { ...record, syncStatus: 'synced', lastAttemptAt: now, nextAttemptAt: null });
    }
  },

  async markRetryable(updates: readonly RetryUpdate[], now: string) {
    for (const update of updates) {
      const record = records.get(update.id);
      if (!record) continue;

      records.set(update.id, {
        ...record,
        syncStatus: update.syncStatus,
        retryCount: update.retryCount,
        lastAttemptAt: now,
        nextAttemptAt: update.nextAttemptAt,
      });
    }
  },

  async releaseStuckSyncing() {
    let recovered = 0;

    for (const [id, record] of records) {
      if (record.syncStatus !== 'syncing') continue;
      records.set(id, { ...record, syncStatus: 'pending', nextAttemptAt: null });
      recovered += 1;
    }

    return recovered;
  },

  async retryFailed(userId: string) {
    let revived = 0;

    for (const [id, record] of records) {
      if (record.userId !== userId || record.syncStatus !== 'failed') continue;
      records.set(id, { ...record, syncStatus: 'pending', retryCount: 0, nextAttemptAt: null });
      revived += 1;
    }

    return revived;
  },

  async counts(userId: string) {
    const counts: PendingCounts = { pending: 0, syncing: 0, synced: 0, failed: 0 };

    for (const record of records.values()) {
      if (record.userId !== userId) continue;
      counts[record.syncStatus] += 1;
    }

    return counts;
  },

  async listRecent(userId: string, vehicleId: string | null, limit: number) {
    return [...records.values()]
      .filter(
        (record) =>
          record.userId === userId && (vehicleId === null || record.vehicleId === vehicleId)
      )
      .sort((a, b) => byCaptureOrderAsc(b, a))
      .slice(0, limit);
  },

  async deleteSyncedBefore(cutoff: string) {
    let removed = 0;

    for (const [id, record] of records) {
      if (record.syncStatus !== 'synced' || record.createdAt >= cutoff) continue;
      records.delete(id);
      removed += 1;
    }

    return removed;
  },
};
