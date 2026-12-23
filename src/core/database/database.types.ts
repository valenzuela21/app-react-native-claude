/**
 * Local persistence contract for GPS location records.
 *
 * This module is pure TypeScript: no React Native, no Axios, no SQLite. Both
 * the native (SQLite) and web implementations satisfy `LocationStore`, and the
 * synchronization service talks only to this interface.
 */

/** Lifecycle of a locally captured record. Mirrors `system-architecture.md` §12.4. */
export type SyncStatus = 'pending' | 'syncing' | 'synced' | 'failed';

export interface LocationRecord {
  /**
   * Stable, client-generated identifier. It is created once at capture time and
   * never regenerated on retry — this is the idempotency key the backend needs
   * to detect duplicates (`system-architecture.md` §12.6).
   */
  id: string;
  /**
   * Owner of the record. Records are scoped per user so that a logout followed
   * by a different login can never transmit someone else's locations
   * (`system-architecture.md` §12.11).
   */
  userId: string;
  vehicleId: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  speed: number | null;
  heading: number | null;
  altitude: number | null;
  /** Original GPS capture instant, ISO-8601 in UTC. Never rewritten on retry. */
  recordedAt: string;
  /** When the row was persisted locally, ISO-8601 in UTC. */
  createdAt: string;
  syncStatus: SyncStatus;
  retryCount: number;
  /** Last transmission attempt, ISO-8601 in UTC, or null if never attempted. */
  lastAttemptAt: string | null;
  /**
   * Earliest instant at which this record may be transmitted again, ISO-8601 in
   * UTC. Persisting the backoff deadline (instead of deriving it at runtime)
   * means the retry schedule survives an application restart.
   */
  nextAttemptAt: string | null;
}

/** Fields supplied by the capture pipeline; the rest is derived by the store. */
export type NewLocationRecord = Omit<
  LocationRecord,
  'syncStatus' | 'retryCount' | 'lastAttemptAt' | 'nextAttemptAt' | 'createdAt'
> & {
  createdAt?: string;
};

/**
 * Outcome the synchronization service writes back for a record that was not
 * acknowledged. The service owns the retry policy; the store only persists it.
 */
export interface RetryUpdate {
  id: string;
  /** Already-incremented attempt counter. */
  retryCount: number;
  /** `pending` to retry later, `failed` to park the record without deleting it. */
  syncStatus: Extract<SyncStatus, 'pending' | 'failed'>;
  nextAttemptAt: string | null;
}

export interface PendingCounts {
  pending: number;
  syncing: number;
  synced: number;
  failed: number;
}

export interface LocationStore {
  /** Opens the database and applies migrations. Safe to call repeatedly. */
  initialize(): Promise<void>;

  /**
   * Persists a captured location. Must be called before any network attempt.
   * Re-inserting an existing id is a no-op, which keeps capture idempotent.
   */
  insert(record: NewLocationRecord): Promise<void>;

  /**
   * Atomically claims up to `limit` transmittable records for the given user and
   * marks them `syncing`, oldest capture first. Only records whose backoff
   * deadline has passed are eligible. Claiming prevents two synchronization
   * passes from sending the same batch twice.
   */
  claimBatch(userId: string, limit: number, now: string): Promise<LocationRecord[]>;

  /** Marks records as acknowledged by the backend. */
  markSynced(ids: readonly string[], now: string): Promise<void>;

  /** Applies retry outcomes. Records are updated in place, never deleted. */
  markRetryable(updates: readonly RetryUpdate[], now: string): Promise<void>;

  /**
   * Returns records stuck in `syncing` back to `pending`. Used on startup to
   * recover from a process killed mid-synchronization. Returns the number of
   * recovered records.
   */
  releaseStuckSyncing(): Promise<number>;

  /** Moves `failed` records back to `pending` for a user-initiated retry. */
  retryFailed(userId: string): Promise<number>;

  counts(userId: string): Promise<PendingCounts>;

  /** Most recent records first, for the trip/history view. */
  listRecent(userId: string, vehicleId: string | null, limit: number): Promise<LocationRecord[]>;

  /**
   * Deletes `synced` records older than the cutoff. Records in any other state
   * are never touched: unacknowledged data must survive
   * (`system-architecture.md` §12.10).
   */
  deleteSyncedBefore(cutoff: string): Promise<number>;
}
