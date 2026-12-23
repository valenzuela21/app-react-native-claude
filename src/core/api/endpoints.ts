/**
 * Endpoint registry.
 *
 * Only paths documented in `docs/aquitecture/backend-architecture.md` appear
 * here as constants. Undocumented endpoints are NOT invented: see
 * `TRACKING_SYNC_PATH` in `@/core/config/env`, which must be supplied by
 * configuration once the backend contract is confirmed.
 *
 * Paths are relative to `API_URL` (`<base>/api/v1`).
 */

export const AUTH_ENDPOINTS = {
  /** POST — authenticates an existing user. */
  login: '/auth/login',
  /** POST — creates a company and its first administrator. */
  register: '/auth/register',
  /** GET — returns the user associated with the supplied token. */
  me: '/auth/me',
} as const;

export const VEHICLE_ENDPOINTS = {
  /** GET (list) / POST (create). */
  root: '/vehicles',
  /** GET / PATCH / DELETE for a single vehicle. */
  byId: (vehicleId: string) => `/vehicles/${encodeURIComponent(vehicleId)}`,
} as const;

export const COMPANY_ENDPOINTS = {
  root: '/companies',
  byId: (companyId: string) => `/companies/${encodeURIComponent(companyId)}`,
} as const;

/**
 * Health endpoints live outside the `/api/v1` prefix, so they are absolute
 * paths against the base URL rather than `API_URL`.
 */
export const HEALTH_ENDPOINTS = {
  liveness: '/health',
  readiness: '/health/ready',
} as const;
