import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';

import { tokenStorage } from '@/core/storage/token.storage';

import { AUTH_ENDPOINTS } from './endpoints';
import { createApiError, kindFromStatus } from './errors';

/**
 * Request and response interceptors for the centralized client.
 *
 * Responsibilities:
 *  - attach the bearer token to protected requests;
 *  - normalize every transport failure into an `ApiError`;
 *  - notify the session layer exactly once when the backend rejects the token.
 *
 * No token refresh is implemented. `docs/development/security.md` §3 and
 * `backend-architecture.md` §6 both state that a refresh mechanism must not be
 * assumed until the backend documents one.
 */

type UnauthorizedListener = () => void;

let unauthorizedListener: UnauthorizedListener | null = null;

/**
 * Registered by the session layer. Kept as a callback rather than a direct
 * import so the networking core does not depend on the auth feature.
 */
export function setUnauthorizedListener(listener: UnauthorizedListener | null): void {
  unauthorizedListener = listener;
}

/** Endpoints that are expected to answer 401 as a normal outcome. */
const PUBLIC_AUTH_PATHS: readonly string[] = [AUTH_ENDPOINTS.login, AUTH_ENDPOINTS.register];

function isPublicAuthRequest(config: InternalAxiosRequestConfig | undefined): boolean {
  const url = config?.url ?? '';
  return PUBLIC_AUTH_PATHS.some((path) => url.startsWith(path));
}

export function installInterceptors(client: AxiosInstance): void {
  client.interceptors.request.use(async (config) => {
    if (isPublicAuthRequest(config)) {
      return config;
    }

    const token = await tokenStorage.getAccessToken();

    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }

    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    (error: unknown) => {
      throw normalizeError(error);
    }
  );
}

function normalizeError(error: unknown): Error {
  if (!isAxiosError(error)) {
    return error instanceof Error
      ? createApiError('unknown', error.message)
      : createApiError('unknown', 'Unknown request failure');
  }

  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return createApiError('timeout', 'Request timed out');
  }

  const { response } = error;

  // No response at all: DNS failure, refused connection, offline device, or an
  // upload interrupted mid-flight.
  if (!response) {
    return createApiError('network', 'Network request failed');
  }

  const status = response.status;
  const kind = kindFromStatus(status);

  if (kind === 'unauthorized' && !isPublicAuthRequest(error.config)) {
    // The stored token is no longer accepted. Clearing the session here (once,
    // centrally) is what prevents the "infinite retry loop for unauthorized
    // requests" that security.md §13 warns about.
    unauthorizedListener?.();
  }

  // The error DTO is explicitly unconfirmed (backend-architecture.md §10/§11),
  // so the response body is never parsed for a message to show the user.
  return createApiError(kind, `Request failed with status ${status}`, status);
}

function isAxiosError(error: unknown): error is AxiosError {
  return typeof error === 'object' && error !== null && (error as AxiosError).isAxiosError === true;
}
