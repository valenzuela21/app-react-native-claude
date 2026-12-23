# Navigation – Technical Reference

## 1. Purpose

Define navigation standards for the React Native application.

Use React Navigation as the navigation solution unless the project already uses another established navigation framework.

Official documentation: https://reactnavigation.org/docs/getting-started

## 2. Navigation Architecture

Organize navigation inside `src/app/navigation/`.

```text
src/app/navigation/
├── index.tsx
├── RootNavigator.tsx
├── AuthNavigator.tsx
├── MainNavigator.tsx
├── types.ts
└── linking.ts
```

## 3. Navigation Types

All navigation routes must be strongly typed.

```ts
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  VehicleDetails: {
    vehicleId: string;
  };
  TrackingDetails: {
    vehicleId: string;
  };
};
```

Use typed navigation and route props.

## 4. Navigation Patterns

Recommended navigators:

- Native Stack: Main application navigation.
- Bottom Tabs: Main application sections.
- Drawer: Secondary navigation when justified.
- Modal: Temporary workflows and forms.

Avoid unnecessary navigator nesting.

## 5. Authentication Navigation

Separate authenticated and unauthenticated navigation.

```text
RootNavigator
├── AuthNavigator
│   ├── Login
│   ├── ForgotPassword
│   └── ResetPassword
│
└── MainNavigator
    ├── Dashboard
    ├── Vehicles
    ├── Tracking
    └── Alerts
```

Authentication state should control which navigation tree is rendered.

Do not manually navigate to the login screen from every API error. Centralize authentication state changes.

## 6. Protected Routes

- Require a valid authenticated session.
- Restore the session during application initialization.
- Handle expired sessions.
- Prevent unauthorized access to protected screens.
- Avoid exposing protected screens while authentication is loading.

## 7. Deep Linking

Configure deep links for supported application workflows.

Examples:

- `fleetapp://vehicles/123`
- `fleetapp://tracking/123`
- `fleetapp://alerts`

Validate route parameters before using them.

## 8. Navigation Best Practices

- Keep navigation configuration outside feature components.
- Avoid passing large objects through route parameters.
- Pass identifiers instead of complete domain entities.
- Keep navigation types centralized.
- Use navigation helpers when they improve consistency.
- Avoid duplicated navigation logic.

## 9. Rules for Claude Code

1. Inspect the existing navigation implementation.
2. Reuse existing navigators.
3. Type all route parameters.
4. Keep authentication flows separate.
5. Avoid unnecessary nested navigators.
6. Do not pass sensitive information through route parameters.
7. Verify deep linking and navigation behavior after changes.