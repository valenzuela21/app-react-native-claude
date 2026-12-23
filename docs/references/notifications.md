# Notifications – Technical Reference

## 1. Purpose

Define standards for push notifications, local notifications, device tokens, notification permissions, and notification-driven application workflows.

## 2. Recommended Technologies

Depending on the project setup:

- Firebase Cloud Messaging (FCM).
- React Native Firebase Messaging.
- Expo Notifications.
- Notifee for advanced local notification functionality.

Official documentation:

- Firebase: https://firebase.google.com/docs/cloud-messaging
- React Native Firebase: https://rnfirebase.io/messaging/usage
- Expo Notifications: https://docs.expo.dev/versions/latest/sdk/notifications/
- Notifee: https://notifee.app/react-native/docs/overview

Verify compatibility before selecting or installing a library.

## 3. Notification Categories

The fleet monitoring application may support:

- Vehicle entering or leaving a geofence.
- Vehicle stopped unexpectedly.
- Speed limit exceeded.
- GPS signal lost.
- Vehicle maintenance required.
- Emergency alerts.
- Driver-related alerts.
- System notifications.

## 4. Notification Data Model

```ts
export type NotificationType =
  | 'geofence'
  | 'speed_limit'
  | 'vehicle_stopped'
  | 'gps_signal_lost'
  | 'maintenance'
  | 'emergency';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  vehicleId?: string;
  createdAt: string;
  read: boolean;
}
```

## 5. Device Token Management

Requirements:

- Request notification permission.
- Register the device with the notification provider.
- Obtain the device token.
- Send the token to the backend.
- Associate the token with the authenticated user and device.
- Handle token refresh.
- Unregister tokens when appropriate.

Never assume a device token remains unchanged permanently.

## 6. Notification Lifecycle

Handle the following application states:

### Foreground

The application is currently open.

- Receive notifications.
- Update application state.
- Display an in-app notification or local notification when appropriate.

### Background

The application is running in the background.

- Handle notification interactions.
- Navigate to the relevant feature when the user opens a notification.

### Terminated

The application is not currently running.

- Handle notification launch events.
- Restore the application session.
- Validate the notification payload.
- Navigate only after application initialization.

## 7. Notification Architecture

Suggested structure:

```text
src/core/notifications/
├── notification.service.ts
├── notification.permissions.ts
├── notification.handlers.ts
├── notification.types.ts
└── notification.utils.ts
```

## 8. Notification Navigation

Use notification payloads to identify the destination.

Example:

```json
{
  "type": "speed_limit",
  "vehicleId": "vehicle-123",
  "notificationId": "alert-456"
}
```

The application should:

1. Validate the payload.
2. Check authentication.
3. Resolve the destination.
4. Navigate to the relevant screen.
5. Load the latest information from the backend.

Do not trust notification payloads as the source of truth for sensitive information.

## 9. Android and iOS Considerations

Android:
- Configure notification channels.
- Handle runtime notification permissions on supported Android versions.
- Configure Firebase correctly.
- Test foreground services separately from notifications.

iOS:
- Configure APNs.
- Configure notification permissions.
- Handle foreground presentation.
- Test background and terminated application behavior.

## 10. Security

- Never include passwords or access tokens in notification payloads.
- Avoid exposing sensitive personal information.
- Validate incoming payloads.
- Enforce backend authorization when opening protected resources.
- Avoid relying on push delivery as a guaranteed communication mechanism.

## 11. Rules for Claude Code

1. Reuse the existing notification service.
2. Handle foreground, background, and terminated states.
3. Implement token refresh.
4. Validate notification payloads.
5. Keep notification logic outside presentation components.
6. Configure Android and iOS independently.
7. Avoid duplicate notification handlers.
8. Test notification interactions on physical devices.