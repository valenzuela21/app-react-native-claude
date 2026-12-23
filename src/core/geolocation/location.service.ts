import * as Location from 'expo-location';

import {
  LocationError,
  type Coordinates,
  type TrackingAccuracy,
  type TrackingConfig,
} from './location.types';
import { isValidCoordinates, toStoredHeading, toStoredMetric } from './location.utils';

/**
 * Foreground GPS access.
 *
 * This service owns every call into `expo-location` for position reading, per
 * `docs/references/geolocation.md` §9. It never persists or transmits anything:
 * the tracking feature decides what to do with each fix.
 */

const ACCURACY_BY_PROFILE: Record<TrackingAccuracy, Location.Accuracy> = {
  low: Location.Accuracy.Low,
  balanced: Location.Accuracy.Balanced,
  high: Location.Accuracy.High,
};

export interface LocationSubscription {
  remove(): void;
}

function toCoordinates(position: Location.LocationObject): Coordinates {
  const { coords } = position;

  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    accuracy: toStoredMetric(coords.accuracy) ?? undefined,
    altitude: typeof coords.altitude === 'number' ? coords.altitude : undefined,
    heading: toStoredHeading(coords.heading) ?? undefined,
    speed: toStoredMetric(coords.speed) ?? undefined,
    timestamp: position.timestamp,
  };
}

/** One-shot read, used to show a position before tracking starts. */
export async function getCurrentCoordinates(
  config: TrackingConfig
): Promise<Coordinates> {
  try {
    const position = await Location.getCurrentPositionAsync({
      accuracy: ACCURACY_BY_PROFILE[config.accuracy],
    });

    const coordinates = toCoordinates(position);

    if (!isValidCoordinates(coordinates)) {
      throw new LocationError('invalidData', 'Received an invalid GPS fix');
    }

    return coordinates;
  } catch (error) {
    if (error instanceof LocationError) {
      throw error;
    }
    throw new LocationError('unavailable', 'Could not obtain a GPS fix');
  }
}

/**
 * Subscribes to foreground position updates.
 *
 * Invalid fixes are passed to `onInvalid` rather than silently dropped, so the
 * caller can surface "waiting for a usable signal" instead of appearing frozen.
 * The returned subscription must be removed by the caller: leaking it would keep
 * the GPS radio alive and drain the battery.
 */
export async function watchCoordinates(
  config: TrackingConfig,
  handlers: {
    onLocation: (coordinates: Coordinates) => void;
    onInvalid?: (coordinates: Coordinates) => void;
  }
): Promise<LocationSubscription> {
  const subscription = await Location.watchPositionAsync(
    {
      accuracy: ACCURACY_BY_PROFILE[config.accuracy],
      distanceInterval: config.distanceInterval,
      timeInterval: config.timeInterval,
    },
    (position) => {
      const coordinates = toCoordinates(position);

      if (!isValidCoordinates(coordinates)) {
        handlers.onInvalid?.(coordinates);
        return;
      }

      handlers.onLocation(coordinates);
    }
  );

  return subscription;
}
