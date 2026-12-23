import { QueryClient } from '@tanstack/react-query';

import { isApiError } from '@/core/api/errors';

/**
 * Server-state cache.
 *
 * Retry policy: only transport-level failures are retried. Retrying a 401, 403,
 * 404 or 409 would be pointless and, for 401, would amplify the unauthorized
 * loop that `security.md` §13 warns about — the response interceptor has
 * already ended the session by then.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, error) => {
          if (isApiError(error) && !error.isRetryable) {
            return false;
          }
          return failureCount < 2;
        },
        retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
        staleTime: 30_000,
        // The vehicle list is fleet state that changes outside the app, so a
        // refetch when the user returns to the screen is worth the request.
        refetchOnWindowFocus: true,
      },
      mutations: {
        retry: false,
      },
    },
  });
}
