import type { LocationRecord } from '@/core/database/database.types';

/**
 * Synchronization contracts.
 *
 * The service depends on the `LocationUploader` port rather than on Axios, so
 * the transport (and the still-unconfirmed ingestion payload) stays in the
 * tracking feature's data layer.
 */

/**
 * What the backend confirmed for a transmitted batch.
 *
 * Partial acknowledgement is a first-class case: `system-architecture.md` §12.5
 * forbids marking a whole batch as synchronized when only some records were
 * confirmed.
 */
export interface BatchAcknowledgement {
  /** Records the backend explicitly confirmed as stored. */
  readonly acceptedIds: readonly string[];
  /**
   * Records the backend permanently rejected, for example failed validation.
   * These are parked as `failed` instead of being retried forever — and are
   * still never deleted.
   */
  readonly rejectedIds: readonly string[];
  /**
   * Set only when the response unambiguously confirms the entire batch (for
   * example a 2xx with no per-record detail). Any uploader that cannot prove
   * full acceptance must leave this false and enumerate `acceptedIds`.
   */
  readonly acknowledgedAll: boolean;
}

export interface LocationUploader {
  /**
   * False while the backend ingestion contract is unconfirmed. The service
   * refuses to transmit in that case instead of guessing an endpoint.
   */
  readonly isConfigured: boolean;
  upload(records: readonly LocationRecord[]): Promise<BatchAcknowledgement>;
}

/** Why a synchronization pass stopped. */
export type SyncStopReason =
  /** Nothing left to transmit. */
  | 'drained'
  /** The ingestion endpoint is not configured; records stay queued locally. */
  | 'notConfigured'
  /** No usable network; records stay queued locally. */
  | 'offline'
  /** A transient transport failure: the queue will be retried after backoff. */
  | 'transportFailure'
  /** The backend rejected the token. The session layer handles it. */
  | 'unauthorized'
  /** Safety cap on batches per pass, to keep a pass bounded. */
  | 'batchLimitReached'
  /** Another pass was already running. */
  | 'alreadyRunning'
  /** No authenticated user to attribute records to. */
  | 'noSession';

export interface SyncReport {
  readonly stopReason: SyncStopReason;
  readonly attempted: number;
  readonly synced: number;
  readonly retried: number;
  readonly failed: number;
  readonly batches: number;
}

export const EMPTY_SYNC_REPORT: SyncReport = {
  stopReason: 'drained',
  attempted: 0,
  synced: 0,
  retried: 0,
  failed: 0,
  batches: 0,
};

/**
 * What caused a pass. Capture deliberately does not appear here: syncing on
 * every fix would defeat the batching that keeps radio use (and battery drain)
 * low. The scheduler's interval and connectivity triggers cover it.
 */
export type SyncTrigger =
  | 'startup'
  | 'connectivityRestored'
  | 'appForeground'
  | 'interval'
  | 'manual';
