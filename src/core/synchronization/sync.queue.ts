import { locationStore } from '@/core/database/database';
import type { LocationRecord, RetryUpdate } from '@/core/database/database.types';
import { SYNC_MAX_RETRIES } from '@/core/config/env';

import { nextAttemptAt } from './sync.utils';
import type { BatchAcknowledgement } from './sync.types';

/**
 * The pending-synchronization queue.
 *
 * This is the only module that translates a backend verdict into local state
 * changes. It guarantees the invariants from `system-architecture.md` §12.5 and
 * §12.6:
 *  - records are claimed before transmission, so no batch is sent twice;
 *  - a record is marked `synced` only when the backend confirmed *that record*;
 *  - unacknowledged records return to a retryable state;
 *  - nothing is ever deleted as a result of a failure.
 */

export interface AppliedOutcome {
  readonly synced: number;
  readonly retried: number;
  readonly failed: number;
}

export async function claimNextBatch(
  userId: string,
  limit: number,
  now: Date = new Date()
): Promise<LocationRecord[]> {
  return locationStore.claimBatch(userId, limit, now.toISOString());
}

/**
 * Applies a backend acknowledgement to a claimed batch.
 *
 * Records missing from both `acceptedIds` and `rejectedIds` are treated as
 * unacknowledged and go back to `pending` with an incremented attempt counter —
 * never as synced.
 */
export async function applyAcknowledgement(
  claimed: readonly LocationRecord[],
  acknowledgement: BatchAcknowledgement,
  now: Date = new Date()
): Promise<AppliedOutcome> {
  const timestamp = now.toISOString();
  const claimedIds = new Set(claimed.map((record) => record.id));

  // Only trust acknowledgements for records actually in this batch.
  const accepted = acknowledgement.acknowledgedAll
    ? [...claimedIds]
    : acknowledgement.acceptedIds.filter((id) => claimedIds.has(id));

  const acceptedSet = new Set(accepted);
  const rejected = acknowledgement.rejectedIds.filter(
    (id) => claimedIds.has(id) && !acceptedSet.has(id)
  );
  const rejectedSet = new Set(rejected);

  const unacknowledged = claimed.filter(
    (record) => !acceptedSet.has(record.id) && !rejectedSet.has(record.id)
  );

  if (accepted.length > 0) {
    await locationStore.markSynced(accepted, timestamp);
  }

  const updates: RetryUpdate[] = [
    // Permanent rejections are parked, not retried: retrying a payload the
    // backend refuses on validation grounds would loop forever.
    ...rejected.map<RetryUpdate>((id) => ({
      id,
      retryCount: (claimed.find((record) => record.id === id)?.retryCount ?? 0) + 1,
      syncStatus: 'failed',
      nextAttemptAt: null,
    })),
    ...unacknowledged.map<RetryUpdate>((record) => toRetryUpdate(record, now)),
  ];

  if (updates.length > 0) {
    await locationStore.markRetryable(updates, timestamp);
  }

  return {
    synced: accepted.length,
    retried: unacknowledged.length,
    failed: rejected.length,
  };
}

/**
 * Returns a whole claimed batch to a retryable state after a transport failure.
 * Used when the request itself failed, so the backend expressed no verdict.
 */
export async function releaseBatchForRetry(
  claimed: readonly LocationRecord[],
  now: Date = new Date()
): Promise<AppliedOutcome> {
  if (claimed.length === 0) {
    return { synced: 0, retried: 0, failed: 0 };
  }

  const updates = claimed.map((record) => toRetryUpdate(record, now));
  await locationStore.markRetryable(updates, now.toISOString());

  return {
    synced: 0,
    retried: updates.filter((update) => update.syncStatus === 'pending').length,
    failed: updates.filter((update) => update.syncStatus === 'failed').length,
  };
}

/**
 * Returns a claimed batch to `pending` without consuming retry budget.
 *
 * Used when the failure is about the session rather than the data (401): the
 * records are perfectly valid and must not be penalised for an expired token.
 */
export async function releaseBatchUnpenalized(
  claimed: readonly LocationRecord[],
  now: Date = new Date()
): Promise<void> {
  if (claimed.length === 0) {
    return;
  }

  await locationStore.markRetryable(
    claimed.map<RetryUpdate>((record) => ({
      id: record.id,
      retryCount: record.retryCount,
      syncStatus: 'pending',
      nextAttemptAt: null,
    })),
    now.toISOString()
  );
}

function toRetryUpdate(record: LocationRecord, now: Date): RetryUpdate {
  const retryCount = record.retryCount + 1;
  const exhausted = retryCount >= SYNC_MAX_RETRIES;

  return {
    id: record.id,
    retryCount,
    // Exhausted records are parked as `failed` so they stop consuming battery
    // and bandwidth. They stay on disk and a manual retry can revive them.
    syncStatus: exhausted ? 'failed' : 'pending',
    nextAttemptAt: exhausted ? null : nextAttemptAt(retryCount, now),
  };
}
