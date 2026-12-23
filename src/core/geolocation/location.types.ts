/**
 * Geolocation types, aligned with `docs/references/geolocation.md` §3 and §7.
 * Pure TypeScript: no dependency on `expo-location` so the domain can use it.
 */

export interface Coordinates {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  heading?: number;
  speed?: number;
  /** Milliseconds since epoch, as reported by the platform. */
  timestamp: number;
}

export type TrackingAccuracy = 'low' | 'balanced' | 'high';

export interface TrackingConfig {
  accuracy: TrackingAccuracy;
  /** Minimum movement, in meters, between updates. */
  distanceInterval: number;
  /** Minimum delay, in milliseconds, between updates (Android). */
  timeInterval: number;
  backgroundEnabled: boolean;
}

/**
 * Default profile for fleet monitoring.
 *
 * `balanced` accuracy with a 25 m / 10 s floor keeps the GPS radio off most of
 * the time, which `geolocation.md` §8 requires. Continuous `Highest` accuracy is
 * deliberately avoided.
 *
 * `backgroundEnabled` is false: background collection must only be enabled when
 * explicitly required (`security.md` §10), and it additionally needs a
 * development build plus Play Store / App Store review for the background
 * location permission.
 */
export const DEFAULT_TRACKING_CONFIG: TrackingConfig = {
  accuracy: 'balanced',
  distanceInterval: 25,
  timeInterval: 10000,
  backgroundEnabled: false,
};

export type PermissionState =
  | 'granted'
  | 'denied'
  /** Denied and the OS will not prompt again: the user must use Settings. */
  | 'blocked'
  | 'undetermined'
  /** Permission is irrelevant because location services are switched off. */
  | 'servicesDisabled';

export interface LocationPermissionResult {
  readonly state: PermissionState;
  readonly canAskAgain: boolean;
}

/** Reasons a capture attempt can fail without being a programming error. */
export type LocationErrorReason = 'permission' | 'servicesDisabled' | 'unavailable' | 'invalidData';

export class LocationError extends Error {
  readonly reason: LocationErrorReason;

  constructor(reason: LocationErrorReason, message: string) {
    super(message);
    this.name = 'LocationError';
    this.reason = reason;
  }
}
