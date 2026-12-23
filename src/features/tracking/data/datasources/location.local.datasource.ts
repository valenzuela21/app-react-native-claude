import * as Crypto from 'expo-crypto';

import { locationStore } from '@/core/database/database';
import type { LocationRecord, NewLocationRecord, PendingCounts } from '@/core/database/database.types';

/**
 * Local persistence datasource.
 *
 * The id is generated here, once, at capture time, using a cryptographically
 * strong V4 UUID. It is the idempotency key the backend needs to deduplicate
 * replayed batches (`system-architecture.md` §12.6), so it must never be
 * regenerated for an existing record on retry.
 */

export function createRecordId(): string {
  return Crypto.randomUUID();
}

export const locationLocalDataSource = {
  async initialize(): Promise<void> {
    await locationStore.initialize();
  },

  async insert(record: NewLocationRecord): Promise<void> {
    await locationStore.insert(record);
  },

  async listRecent(
    identityKey: string,
    vehicleId: string | null,
    limit: number
  ): Promise<LocationRecord[]> {
    return locationStore.listRecent(identityKey, vehicleId, limit);
  },

  async counts(identityKey: string): Promise<PendingCounts> {
    return locationStore.counts(identityKey);
  },

  async retryFailed(identityKey: string): Promise<number> {
    return locationStore.retryFailed(identityKey);
  },
};
