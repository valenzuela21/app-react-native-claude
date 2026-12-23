import type { Coordinates } from './location.types';

/**
 * Geographic validation and derived trip metrics.
 *
 * Validation runs before persistence: `business-rules.md` §4 requires
 * coordinates within valid geographic ranges and timestamps in UTC.
 */

const EARTH_RADIUS_METERS = 6371008.8;

export function isValidLatitude(value: number): boolean {
  return Number.isFinite(value) && value >= -90 && value <= 90;
}

export function isValidLongitude(value: number): boolean {
  return Number.isFinite(value) && value >= -180 && value <= 180;
}

/**
 * Rejects coordinates that cannot be real fixes.
 *
 * Exact (0, 0) is treated as invalid: it is in the Gulf of Guinea and is the
 * classic signature of an uninitialized GPS reading rather than a vehicle.
 */
export function isValidCoordinates(coordinates: Coordinates): boolean {
  if (!isValidLatitude(coordinates.latitude) || !isValidLongitude(coordinates.longitude)) {
    return false;
  }

  if (coordinates.latitude === 0 && coordinates.longitude === 0) {
    return false;
  }

  if (!Number.isFinite(coordinates.timestamp) || coordinates.timestamp <= 0) {
    return false;
  }

  return true;
}

/** Normalizes a platform timestamp to an ISO-8601 UTC string. */
export function toUtcIso(timestamp: number): string {
  return new Date(timestamp).toISOString();
}

export function nowUtcIso(): string {
  return new Date().toISOString();
}

/**
 * Converts an optional numeric reading into a storable value.
 * Negative speed/accuracy readings mean "unknown" on both platforms.
 */
export function toStoredMetric(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return null;
  }
  return value;
}

/** Heading is only meaningful in [0, 360). */
export function toStoredHeading(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value >= 360) {
    return null;
  }
  return value;
}

export function toStoredAltitude(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  return value;
}

/** Great-circle distance in meters between two points. */
export function distanceInMeters(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number }
): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

  const deltaLat = toRadians(to.latitude - from.latitude);
  const deltaLon = toRadians(to.longitude - from.longitude);
  const fromLat = toRadians(from.latitude);
  const toLat = toRadians(to.latitude);

  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.sin(deltaLon / 2) ** 2 * Math.cos(fromLat) * Math.cos(toLat);

  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(2)} km`;
}

/** Formats a speed in m/s as km/h. */
export function formatSpeed(metersPerSecond: number | null): string {
  if (metersPerSecond === null) {
    return '—';
  }
  return `${Math.round(metersPerSecond * 3.6)} km/h`;
}

export function formatCoordinate(value: number): string {
  return value.toFixed(5);
}
