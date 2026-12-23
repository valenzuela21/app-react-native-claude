# Geolocation – Technical Reference

## 1. Purpose

Define standards for GPS access, location permissions, real-time vehicle tracking, background location updates, and geographic data processing.

This document is especially important for the fleet monitoring functionality.

## 2. Recommended Libraries

Evaluate libraries according to the project's React Native setup:

- Expo Location: https://docs.expo.dev/versions/latest/sdk/location/
- React Native Geolocation Service: https://github.com/Agontuk/react-native-geolocation-service
- React Native Maps: https://github.com/react-native-maps/react-native-maps

Do not install multiple location libraries without a clear technical requirement.

## 3. Location Data Model

Use a consistent geographic data structure.

```ts
export interface Coordinates {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  heading?: number;
  speed?: number;
  timestamp: number;
}
```

Vehicle location:

```ts
export interface VehicleLocation {
  vehicleId: string;
  coordinates: Coordinates;
  recordedAt: string;
}
```

Use latitude and longitude in decimal degrees.

## 4. Permissions

Handle permissions explicitly.

Required considerations:

- Foreground location permission.
- Background location permission.
- Permission denied.
- Permission permanently denied.
- Location services disabled.
- Platform-specific restrictions.

Never assume permissions are already granted.

Explain why location access is needed before requesting sensitive permissions.

## 5. Foreground Tracking

Foreground tracking is used while the application is active.

Requirements:

- Request location updates according to business needs.
- Handle GPS accuracy.
- Handle temporary location unavailability.
- Avoid unnecessary updates.
- Clean up subscriptions when components or services stop.

## 6. Background Tracking

Background tracking requires special implementation.

Consider:

- Android foreground services and persistent notifications.
- Android background location restrictions.
- iOS background location capabilities.
- Battery consumption.
- Application termination.
- Device restart behavior.
- Operating system permission policies.

Do not assume a JavaScript timer can maintain background tracking.

Verify that the chosen library supports the required behavior on the installed React Native architecture and OS versions.

## 7. Tracking Configuration

Location updates should be configurable.

Example:

```ts
export interface TrackingConfig {
  accuracy: 'low' | 'balanced' | 'high';
  distanceInterval: number;
  timeInterval: number;
  backgroundEnabled: boolean;
}
```

Avoid using maximum GPS accuracy continuously unless required.

Select update intervals according to fleet monitoring requirements.

## 8. Battery Optimization

- Avoid unnecessary GPS polling.
- Use distance-based updates where appropriate.
- Adjust accuracy according to tracking needs.
- Avoid duplicate subscriptions.
- Stop tracking when it is no longer required.
- Monitor battery impact on real devices.

## 9. Location Permissions Architecture

Keep location logic inside a dedicated service.

Suggested structure:

```text
src/core/geolocation/
├── location.service.ts
├── location.permissions.ts
├── location.types.ts
└── location.utils.ts
```

Feature-specific tracking logic belongs in:

```text
src/features/tracking/
├── data/
├── domain/
└── presentation/
```

## 10. Location Security

- Obtain user consent.
- Protect location data in transit.
- Do not expose precise location in unnecessary logs.
- Restrict access to authorized users.
- Follow applicable privacy and data retention policies.

## 11. Rules for Claude Code

1. Verify the installed location library before implementation.
2. Handle foreground and background permissions separately.
3. Never assume background execution is guaranteed.
4. Clean up location subscriptions.
5. Optimize GPS accuracy and update frequency.
6. Handle unavailable GPS signals.
7. Test on physical Android and iOS devices.
8. Never implement continuous tracking without considering battery consumption and privacy.