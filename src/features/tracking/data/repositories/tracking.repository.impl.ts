import type { LocationRecord, PendingCounts } from '@/core/database/database.types';
import {
  nowUtcIso,
  toStoredAltitude,
  toStoredHeading,
  toStoredMetric,
  toUtcIso,
} from '@/core/geolocation/location.utils';

import type {
  CaptureLocationInput,
  TrackingRepository,
} from '../../domain/repositories/tracking.repository';
import {
  createRecordId,
  locationLocalDataSource,
} from '../datasources/location.local.datasource';

/**
 * `TrackingRepository` implementation.
 *
 * `saveLocation` writes to local storage and nothing else — no network call is
 * attempted here, which is what guarantees capture works offline.
 */
export const trackingRepository: TrackingRepository = {
  async saveLocation(input: CaptureLocationInput): Promise<LocationRecord> {
    const { coordinates } = input;

    const record = {
      id: createRecordId(),
      userId: input.identityKey,
      vehicleId: input.vehicleId,
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
      accuracy: toStoredMetric(coordinates.accuracy),
      speed: toStoredMetric(coordinates.speed),
      heading: toStoredHeading(coordinates.heading),
      altitude: toStoredAltitude(coordinates.altitude),
      // All timestamps are normalized to UTC, per `business-rules.md` §4.
      recordedAt: toUtcIso(coordinates.timestamp),
      createdAt: nowUtcIso(),
    };

    await locationLocalDataSource.insert(record);

    return {
      ...record,
      syncStatus: 'pending',
      retryCount: 0,
      lastAttemptAt: null,
      nextAttemptAt: null,
    };
  },

  async listRecent(identityKey: string, vehicleId: string | null, limit: number) {
    return locationLocalDataSource.listRecent(identityKey, vehicleId, limit);
  },

  async counts(identityKey: string): Promise<PendingCounts> {
    return locationLocalDataSource.counts(identityKey);
  },

  async retryFailed(identityKey: string): Promise<number> {
    return locationLocalDataSource.retryFailed(identityKey);
  },
};
