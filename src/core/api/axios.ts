import axios from 'axios';

import { API_URL, REQUEST_TIMEOUT_MS } from '@/core/config/env';

import { installInterceptors } from './interceptors';

/**
 * The single HTTP client for the whole application.
 *
 * `docs/aquitecture/backend-architecture.md` §9 and
 * `docs/development/coding-standards.md` §8 both forbid per-feature Axios
 * instances: features must import this client (indirectly, through their data
 * layer) so that authentication and error handling stay centralized.
 */
export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

installInterceptors(apiClient);
