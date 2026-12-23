import { isApiError } from '@/core/api/errors';
import { SYNCED_RETENTION_DAYS, SYNC_BATCH_SIZE } from '@/core/config/env';
import { locationStore } from '@/core/database/database';
import { getConnectivityState, isWorthAttempting } from '@/core/network/connectivity';

import {
  applyAcknowledgement,
  claimNextBatch,
  releaseBatchForRetry,
  releaseBatchUnpenalized,
} from './sync.queue';
import { EMPTY_SYNC_REPORT, type LocationUploader, type SyncReport, type SyncStopReason, type SyncTrigger } from './sync.types';
import { retentionCutoff } from './sync.utils';

/**
 * Batch synchronization service.
 *
 * Guarantees enforced here:
 *  - only one pass runs at a time, so there are never duplicate workers
 *    (`system-architecture.md` §12.12 rule 8);
 *  - a failed request never loses data — every claimed record is returned to a
 *    retryable state before the pass exits;
 *  - a pass is bounded, so a huge backlog cannot block the app indefinitely.
 */

/** Safety cap so one pass cannot run forever on a large backlog. */
const MAX_BATCHES_PER_PASS = 20;

let inFlight: Promise<SyncReport> | null = null;
let uploader: LocationUploader | null = null;

/**
 * Registers the transport. Injected at bootstrap by the tracking feature so the
 * synchronization core stays free of Axios and of the unconfirmed payload shape.
 */
export function registerLocationUploader(next: LocationUploader | null): void {
  uploader = next;
}

type SyncListener = (report: SyncReport, trigger: SyncTrigger) => void;

const listeners = new Set<SyncListener>();

export function subscribeToSyncReports(listener: SyncListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit(report: SyncReport, trigger: SyncTrigger): void {
  for (const listener of listeners) {
    listener(report, trigger);
  }
}

function stop(reason: SyncStopReason, partial?: Partial<SyncReport>): SyncReport {
  return { ...EMPTY_SYNC_REPORT, ...partial, stopReason: reason };
}

/**
 * Recovers records interrupted by a process kill and applies the retention
 * policy. Call once during startup, before the first pass.
 */
export async function prepareSynchronization(): Promise<void> {
  await locationStore.initialize();
  await locationStore.releaseStuckSyncing();
  await locationStore.deleteSyncedBefore(retentionCutoff(SYNCED_RETENTION_DAYS));
}

/**
 * Drains the pending queue for a user.
 *
 * Concurrent callers share the in-flight pass rather than starting a second one.
 */
export function synchronizePendingLocations(
  userId: string | null,
  trigger: SyncTrigger = 'manual'
): Promise<SyncReport> {
  if (!userId) {
    return Promise.resolve(stop('noSession'));
  }

  if (inFlight) {
    // Returning the running pass keeps callers informed without duplicating work.
    return inFlight.then(() => stop('alreadyRunning'));
  }

  inFlight = runPass(userId, trigger).finally(() => {
    inFlight = null;
  });

  return inFlight;
}

async function runPass(userId: string, trigger: SyncTrigger): Promise<SyncReport> {
  const activeUploader = uploader;

  if (!activeUploader?.isConfigured) {
    // No endpoint confirmed: records stay queued locally, untouched.
    const report = stop('notConfigured');
    emit(report, trigger);
    return report;
  }

  const connectivity = await getConnectivityState();

  if (!isWorthAttempting(connectivity)) {
    const report = stop('offline');
    emit(report, trigger);
    return report;
  }

  let attempted = 0;
  let synced = 0;
  let retried = 0;
  let failed = 0;
  let batches = 0;
  let stopReason: SyncStopReason = 'drained';

  while (batches < MAX_BATCHES_PER_PASS) {
    const claimed = await claimNextBatch(userId, SYNC_BATCH_SIZE);

    if (claimed.length === 0) {
      stopReason = 'drained';
      break;
    }

    batches += 1;
    attempted += claimed.length;

    try {
      const acknowledgement = await activeUploader.upload(claimed);
      const outcome = await applyAcknowledgement(claimed, acknowledgement);

      synced += outcome.synced;
      retried += outcome.retried;
      failed += outcome.failed;

      // If the backend acknowledged nothing at all, stop rather than grinding
      // through the whole backlog against an endpoint that is not accepting data.
      if (outcome.synced === 0 && outcome.failed === 0) {
        stopReason = 'transportFailure';
        break;
      }
    } catch (error) {
      if (isApiError(error) && error.kind === 'unauthorized') {
        // The records are valid; the session is not. Do not spend retry budget.
        await releaseBatchUnpenalized(claimed);
        stopReason = 'unauthorized';
        break;
      }

      const outcome = await releaseBatchForRetry(claimed);
      retried += outcome.retried;
      failed += outcome.failed;
      stopReason = 'transportFailure';
      break;
    }
  }

  if (batches >= MAX_BATCHES_PER_PASS && stopReason === 'drained') {
    stopReason = 'batchLimitReached';
  }

  const report: SyncReport = { stopReason, attempted, synced, retried, failed, batches };
  emit(report, trigger);
  return report;
}

/** True while a pass is running. Used to render a progress indicator. */
export function isSynchronizing(): boolean {
  return inFlight !== null;
}
