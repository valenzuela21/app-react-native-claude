import type { LocationRecord, PendingCounts } from '@/core/database/database.types';
import type { Coordinates } from '@/core/geolocation/location.types';

/**
 * Repository contract for GPS tracking.
 *
 * Note that there is no "send location" method: transmission is never the
 * caller's concern. The repository persists locally, and the synchronization
 * service drains the queue separately. That separation is what makes the
 * offline-first guarantee structural rather than a matter of discipline.
 */

export interface CaptureLocationInput {
  readonly identityKey: string;
  readonly vehicleId: string;
  readonly coordinates: Coordinates;
}

export interface TrackingRepository {
  /** Validates and persists a captured fix. Resolves with the stored record. */
  saveLocation(input: CaptureLocationInput): Promise<LocationRecord>;

  listRecent(
    identityKey: string,
    vehicleId: string | null,
    limit: number
  ): Promise<LocationRecord[]>;

  counts(identityKey: string): Promise<PendingCounts>;

  /** Moves parked (`failed`) records back into the queue. */
  retryFailed(identityKey: string): Promise<number>;
}
