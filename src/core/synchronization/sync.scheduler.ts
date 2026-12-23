import { AppState, type AppStateStatus } from 'react-native';

import { SYNC_INTERVAL_MS } from '@/core/config/env';
import { subscribeToConnectivity, isWorthAttempting } from '@/core/network/connectivity';

import { prepareSynchronization, synchronizePendingLocations } from './sync.service';
import type { SyncTrigger } from './sync.types';

/**
 * Wires the synchronization triggers listed in `system-architecture.md` §12.9:
 * startup, connectivity restoration, foreground activation, and a periodic
 * sweep. Manual retry is triggered directly from the UI.
 *
 * This scheduler is foreground-only. Per §12.9 and `geolocation.md` §6, a
 * JavaScript timer cannot be assumed to run in the background: real background
 * execution needs `expo-task-manager` plus platform background modes, a
 * development build, and store review — out of scope for this MVP and flagged
 * rather than faked.
 *
 * Must be started only while a user is authenticated.
 */

export interface SyncSchedulerHandle {
  stop(): void;
}

export function startSyncScheduler(getUserId: () => string | null): SyncSchedulerHandle {
  let stopped = false;
  let wasOffline = false;

  const trigger = (reason: SyncTrigger) => {
    if (stopped) return;

    // Fire-and-forget: a failed pass must never surface as an unhandled
    // rejection, and the queue keeps the data either way.
    void synchronizePendingLocations(getUserId(), reason).catch(() => undefined);
  };

  // Startup: recover interrupted records, then drain whatever is queued.
  void prepareSynchronization()
    .then(() => trigger('startup'))
    .catch(() => undefined);

  const unsubscribeConnectivity = subscribeToConnectivity((state) => {
    const usable = isWorthAttempting(state);

    // Only react to the offline -> online edge, not to every network event.
    if (usable && wasOffline) {
      trigger('connectivityRestored');
    }

    wasOffline = !usable;
  });

  const appStateSubscription = AppState.addEventListener('change', (status: AppStateStatus) => {
    if (status === 'active') {
      trigger('appForeground');
    }
  });

  const intervalId = setInterval(() => trigger('interval'), SYNC_INTERVAL_MS);

  return {
    stop() {
      stopped = true;
      clearInterval(intervalId);
      unsubscribeConnectivity();
      appStateSubscription.remove();
    },
  };
}
