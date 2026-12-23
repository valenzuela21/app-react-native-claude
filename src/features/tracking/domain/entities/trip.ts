import type { LocationRecord } from '@/core/database/database.types';
import { distanceInMeters } from '@/core/geolocation/location.utils';

/**
 * Trip metrics derived from locally stored location records.
 *
 * These are computed on the device from data the app itself captured, so they
 * do not depend on any unconfirmed reporting endpoint. They cover the
 * `functional-requirements.md` §2.8 metrics that are derivable from raw GPS:
 * distance travelled, driving time and average speed.
 */

export interface TripSummary {
  readonly pointCount: number;
  readonly distanceMeters: number;
  readonly durationMs: number;
  /** Meters per second, derived from distance over time. */
  readonly averageSpeed: number | null;
  /** Highest instantaneous speed reported by the GPS, in m/s. */
  readonly maxSpeed: number | null;
  readonly startedAt: string | null;
  readonly endedAt: string | null;
}

export const EMPTY_TRIP_SUMMARY: TripSummary = {
  pointCount: 0,
  distanceMeters: 0,
  durationMs: 0,
  averageSpeed: null,
  maxSpeed: null,
  startedAt: null,
  endedAt: null,
};

/**
 * Jumps larger than this between consecutive fixes are excluded from the
 * distance total. A vehicle that appears to teleport several kilometres between
 * two fixes is almost always a GPS artefact after a signal loss, and including
 * it would silently inflate the distance report.
 */
const MAX_PLAUSIBLE_SEGMENT_METERS = 5000;

/**
 * Builds a summary from records. The input may be in any order; it is sorted by
 * capture time so that the distance is accumulated along the real path.
 */
export function summarizeTrip(records: readonly LocationRecord[]): TripSummary {
  if (records.length === 0) {
    return EMPTY_TRIP_SUMMARY;
  }

  const ordered = [...records].sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));

  let distanceMeters = 0;
  let maxSpeed: number | null = null;

  for (let index = 0; index < ordered.length; index += 1) {
    const current = ordered[index];

    if (current.speed !== null && (maxSpeed === null || current.speed > maxSpeed)) {
      maxSpeed = current.speed;
    }

    if (index === 0) continue;

    const segment = distanceInMeters(ordered[index - 1], current);

    if (segment <= MAX_PLAUSIBLE_SEGMENT_METERS) {
      distanceMeters += segment;
    }
  }

  const startedAt = ordered[0].recordedAt;
  const endedAt = ordered[ordered.length - 1].recordedAt;
  const durationMs = Math.max(
    0,
    new Date(endedAt).getTime() - new Date(startedAt).getTime()
  );

  return {
    pointCount: ordered.length,
    distanceMeters,
    durationMs,
    averageSpeed: durationMs > 0 ? distanceMeters / (durationMs / 1000) : null,
    maxSpeed,
    startedAt,
    endedAt,
  };
}

export function formatDuration(durationMs: number): string {
  const totalSeconds = Math.floor(durationMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours} h ${minutes} min`;
  }

  if (minutes > 0) {
    return `${minutes} min ${seconds} s`;
  }

  return `${seconds} s`;
}
