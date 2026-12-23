# State Management – Technical Reference

## 1. Purpose

Define how application state should be managed, shared, persisted, and synchronized.

## 2. State Categories

Separate state into four categories:

### Local UI State

Used by individual components.

Examples:
- Modal visibility.
- Input values.
- Expanded sections.
- Selected tabs.

Use `useState` and `useReducer`.

### Global Application State

Shared across multiple features.

Examples:
- Authenticated user.
- User preferences.
- Current organization.
- Application configuration.

Use Zustand when the project has adopted it.

### Server State

Data obtained from backend APIs.

Examples:
- Vehicle lists.
- Driver information.
- Alerts.
- Fleet information.

Prefer TanStack Query for caching, synchronization, retries, and request lifecycle management when installed and appropriate.

### Persistent State

Information that must survive application restarts.

Examples:
- Authentication session.
- User preferences.
- Selected filters.
- Configuration.

Use appropriate storage mechanisms according to data sensitivity.

## 3. Recommended Zustand Structure

```text
src/core/store/
├── index.ts
└── slices/
    ├── auth.slice.ts
    └── preferences.slice.ts
```

Example:

```ts
import { create } from 'zustand';

interface AuthState {
  accessToken: string | null;
  isAuthenticated: boolean;
  setAccessToken: (token: string | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  isAuthenticated: false,

  setAccessToken: (token) =>
    set({
      accessToken: token,
      isAuthenticated: Boolean(token),
    }),

  logout: () =>
    set({
      accessToken: null,
      isAuthenticated: false,
    }),
}));
```

## 4. State Management Rules

- Avoid putting every component state into a global store.
- Keep state as close as possible to where it is used.
- Avoid duplicating server data in Zustand.
- Use selectors to prevent unnecessary component re-renders.
- Keep stores focused on specific responsibilities.
- Avoid storing derived values that can be calculated.
- Separate business logic from state implementation.

## 5. Server State

Use query caching for backend data.

Example:

```ts
import { useQuery } from '@tanstack/react-query';

export function useVehicles() {
  return useQuery({
    queryKey: ['vehicles'],
    queryFn: () => vehicleRepository.getVehicles(),
  });
}
```

Use mutations for operations that modify backend data.

Invalidate or update relevant queries after successful mutations.

## 6. Persistence

Recommended storage:

| Data | Storage |
|---|---|
| Access tokens | Secure storage |
| Refresh tokens | Secure storage |
| User preferences | AsyncStorage |
| Temporary UI state | Memory |
| Cached server data | Query cache |

Never persist passwords or sensitive credentials unnecessarily.

## 7. Rules for Claude Code

1. Identify the type of state before choosing a solution.
2. Prefer local state for local UI behavior.
3. Use Zustand for shared client state when adopted.
4. Use TanStack Query for server state when adopted.
5. Avoid duplicated state.
6. Keep stores small and modular.
7. Handle loading, error, and success states.
8. Follow existing project dependencies.