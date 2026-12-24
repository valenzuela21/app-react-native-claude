import { API_BASE_URL } from '@/core/config/env';

import { apiClient } from './axios';
import { HEALTH_ENDPOINTS } from './endpoints';
import { isApiError } from './errors';

/**
 * Connectivity probe against the configured backend.
 *
 * `backend-architecture.md` §8 puts the health endpoints outside the `/api/v1`
 * prefix, so the base URL is overridden per request instead of a second Axios
 * instance being created — §9 allows exactly one client.
 *
 * This exists to answer "can this device reach the API at all?", which is the
 * question plain HTTP over a public IP tends to raise: a blocked port, a
 * transport-security rejection and a wrong address all surface as the same
 * silent failure inside a feature screen.
 */

export interface ApiHealthResult {
  /** The service answered the liveness probe. */
  readonly isReachable: boolean;
  /**
   * Readiness, which performs a real PostgreSQL check (§8). `null` when it
   * could not be determined.
   */
  readonly isDatabaseReady: boolean | null;
  /** Short, user-facing summary. Never contains technical detail. */
  readonly message: string;
}

export async function checkApiHealth(): Promise<ApiHealthResult> {
  try {
    await apiClient.get(HEALTH_ENDPOINTS.liveness, { baseURL: API_BASE_URL });
  } catch (error) {
    return {
      isReachable: false,
      isDatabaseReady: null,
      message: describeUnreachable(error),
    };
  }

  try {
    await apiClient.get(HEALTH_ENDPOINTS.readiness, { baseURL: API_BASE_URL });

    return {
      isReachable: true,
      isDatabaseReady: true,
      message: `Conexión correcta con ${API_BASE_URL}.`,
    };
  } catch (error) {
    // §8: readiness answers 503 when the database connection is unavailable.
    // The service itself is up, which is still useful to know.
    if (isApiError(error) && error.kind === 'unavailable') {
      return {
        isReachable: true,
        isDatabaseReady: false,
        message: 'El servidor responde, pero su base de datos no está disponible.',
      };
    }

    return {
      isReachable: true,
      isDatabaseReady: null,
      message: 'El servidor responde, pero no confirmó el estado de su base de datos.',
    };
  }
}

function describeUnreachable(error: unknown): string {
  if (isApiError(error) && (error.kind === 'network' || error.kind === 'timeout')) {
    return (
      `No se pudo establecer conexión con ${API_BASE_URL}. ` +
      'Revisa que el puerto esté abierto desde esta red y que el servidor esté escuchando.'
    );
  }

  // Any HTTP status at all means the host answered, so the address and the
  // transport are fine even if this particular path is not.
  return `El servidor en ${API_BASE_URL} respondió, pero no con un estado correcto.`;
}
