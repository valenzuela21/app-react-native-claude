import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { IS_TRACKING_SYNC_CONFIGURED } from '@/core/config/env';
import type { PendingCounts } from '@/core/database/database.types';
import { useAuthStore } from '@/core/store/slices/auth.slice';
import {
  isSynchronizing,
  subscribeToSyncReports,
  synchronizePendingLocations,
} from '@/core/synchronization/sync.service';
import type { SyncReport } from '@/core/synchronization/sync.types';

import { trackingRepository } from '../../data/repositories/tracking.repository.impl';

/**
 * Local synchronization state for the UI.
 *
 * The counts come from the local database rather than from the server, so this
 * screen keeps working — and keeps telling the truth — while offline.
 */

export const syncKeys = {
  counts: (identityKey: string) => ['sync', 'counts', identityKey] as const,
  recent: (identityKey: string, vehicleId: string | null) =>
    ['sync', 'recent', identityKey, vehicleId] as const,
};

const EMPTY_COUNTS: PendingCounts = { pending: 0, syncing: 0, synced: 0, failed: 0 };

export function useSyncStatus() {
  const identityKey = useAuthStore((state) => state.user?.identityKey ?? null);
  const queryClient = useQueryClient();
  const [lastReport, setLastReport] = useState<SyncReport | null>(null);
  const [isRunning, setIsRunning] = useState(isSynchronizing());

  const countsQuery = useQuery({
    queryKey: syncKeys.counts(identityKey ?? ''),
    queryFn: () => trackingRepository.counts(identityKey as string),
    enabled: identityKey !== null,
    // Local reads are cheap; refresh often enough to feel live while tracking.
    refetchInterval: 5000,
  });

  useEffect(() => {
    // Refresh the counters whenever a pass finishes, whatever triggered it.
    return subscribeToSyncReports((report) => {
      setLastReport(report);
      setIsRunning(false);

      if (identityKey) {
        void queryClient.invalidateQueries({ queryKey: syncKeys.counts(identityKey) });
      }
    });
  }, [identityKey, queryClient]);

  const synchronizeNow = async () => {
    setIsRunning(true);
    try {
      await synchronizePendingLocations(identityKey, 'manual');
    } finally {
      setIsRunning(false);
    }
  };

  const retryFailed = async () => {
    if (!identityKey) return;

    await trackingRepository.retryFailed(identityKey);
    await queryClient.invalidateQueries({ queryKey: syncKeys.counts(identityKey) });
    await synchronizeNow();
  };

  return {
    counts: countsQuery.data ?? EMPTY_COUNTS,
    isLoading: countsQuery.isLoading,
    isRunning,
    lastReport,
    isSyncConfigured: IS_TRACKING_SYNC_CONFIGURED,
    synchronizeNow,
    retryFailed,
  };
}

/** Recently captured records, newest first, for the trip history view. */
export function useRecentLocations(vehicleId: string | null, limit = 100) {
  const identityKey = useAuthStore((state) => state.user?.identityKey ?? null);

  return useQuery({
    queryKey: syncKeys.recent(identityKey ?? '', vehicleId),
    queryFn: () => trackingRepository.listRecent(identityKey as string, vehicleId, limit),
    enabled: identityKey !== null,
    refetchInterval: 5000,
  });
}
