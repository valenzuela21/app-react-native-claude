import type { LocationRecord } from '@/core/database/database.types';
import { LocationError } from '@/core/geolocation/location.types';
import { isValidCoordinates } from '@/core/geolocation/location.utils';

import type { CaptureLocationInput, TrackingRepository } from '../repositories/tracking.repository';

/**
 * Captures one GPS fix.
 *
 * This is the enforcement point for the two hard rules of the offline-first
 * design (`system-architecture.md` §12.3 and §12.12):
 *
 *  1. the fix is validated before it is stored, so invalid coordinates never
 *     enter the queue;
 *  2. the fix is persisted locally and the use case returns — it does not wait
 *     for, or depend on, any network call. Connectivity is irrelevant to whether
 *     a coordinate is captured.
 */
export async function captureLocation(
  repository: TrackingRepository,
  input: CaptureLocationInput
): Promise<LocationRecord> {
  if (input.vehicleId.trim().length === 0) {
    // Business rule: every telemetry record must belong to a valid vehicle
    // (`business-rules.md` §4).
    throw new LocationError('invalidData', 'A vehicle must be selected before tracking');
  }

  if (input.identityKey.trim().length === 0) {
    throw new LocationError('invalidData', 'A session is required to capture locations');
  }

  if (!isValidCoordinates(input.coordinates)) {
    throw new LocationError('invalidData', 'Received an invalid GPS fix');
  }

  return repository.saveLocation(input);
}
