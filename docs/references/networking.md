# Networking – Technical Reference

## 1. Purpose

Define API communication standards, HTTP clients, authentication, interceptors, repositories, DTOs, and error handling.

## 2. Recommended Stack

- Axios: HTTP client.
- TanStack Query: Server-state management, if installed.
- Zod: Runtime validation when required.
- Secure storage: Authentication credentials.

Official documentation:

- Axios: https://axios-http.com/docs/intro
- TanStack Query: https://tanstack.com/query/latest/docs/framework/react/overview
- Zod: https://zod.dev/

## 3. API Architecture

Organize networking inside `src/core/api/`.

```text
src/core/api/
├── client.ts
├── endpoints.ts
├── interceptors.ts
├── errors.ts
└── types.ts
```

Feature-specific data access belongs inside the feature's data layer.

```text
features/vehicles/
├── data/
│   ├── datasources/
│   │   └── vehicle.remote.datasource.ts
│   ├── repositories/
│   │   └── vehicle.repository.impl.ts
│   └── dtos/
│       └── vehicle.dto.ts
├── domain/
│   ├── entities/
│   ├── repositories/
│   └── usecases/
└── presentation/
```

## 4. Axios Client

Create a centralized Axios instance.

```ts
import axios from 'axios';

export const apiClient = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});
```

For non-Expo projects, use the environment configuration already established in the application.

Never hardcode production API URLs or credentials in source code.

## 5. Interceptors

Use request interceptors to attach authentication tokens.

```ts
apiClient.interceptors.request.use(async (config) => {
  const token = await tokenStorage.getAccessToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});
```

Use response interceptors to normalize errors and handle authentication failures.

## 6. Token Refresh

Implement token refresh centrally.

Requirements:

- Detect expired access tokens.
- Refresh the session using the refresh token.
- Prevent multiple simultaneous refresh requests.
- Queue pending requests when necessary.
- Retry eligible requests only once.
- Clear the session when refresh fails.
- Prevent infinite retry loops.

Never log tokens.

## 7. Repository Pattern

Presentation components must not communicate directly with Axios.

Recommended flow:

```text
Screen
  ↓
Hook / ViewModel
  ↓
Use Case
  ↓
Repository Interface
  ↓
Repository Implementation
  ↓
Remote Data Source
  ↓
Axios
  ↓
Backend API
```

Example repository interface:

```ts
export interface VehicleRepository {
  getVehicles(): Promise<Vehicle[]>;
  getVehicleById(id: string): Promise<Vehicle>;
}
```

## 8. Error Handling

Normalize errors into application-level errors.

Recommended categories:

- NetworkError
- UnauthorizedError
- ValidationError
- NotFoundError
- ServerError
- UnknownError

Do not expose backend stack traces or internal implementation details to users.

## 9. API Response Validation

Treat backend responses as external and potentially unreliable data.

Validate critical payloads before converting them into domain entities.

Do not assume that TypeScript interfaces validate runtime responses.

## 10. Networking Best Practices

- Use HTTPS.
- Configure request timeouts.
- Handle offline connectivity.
- Avoid duplicate requests.
- Implement pagination for large collections.
- Use cancellation where appropriate.
- Avoid sending unnecessary payload data.
- Centralize authentication and error handling.
- Never put secrets in frontend environment variables.

## 11. Rules for Claude Code

1. Reuse the centralized API client.
2. Never create Axios instances inside screens.
3. Keep API DTOs separate from domain entities.
4. Use repositories for data access.
5. Centralize error handling.
6. Implement authentication refresh safely.
7. Validate important external payloads.
8. Respect the backend API contract.
9. Do not invent endpoints or response structures.