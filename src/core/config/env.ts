/**
 * Environment configuration.
 *
 * Every value comes from `EXPO_PUBLIC_*` environment variables so that no API
 * URL is hardcoded inside features. See `.env.example` for the full list.
 *
 * Security note: anything prefixed with `EXPO_PUBLIC_` is inlined into the
 * JavaScript bundle and must be considered readable by anyone who can inspect
 * the application package. Never put secrets here.
 */

import Constants from 'expo-constants';
import { Platform } from 'react-native';

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

function ensureLeadingSlash(value: string): string {
  return value.startsWith('/') ? value : `/${value}`;
}

/**
 * Last-resort fallback: the development default documented in
 * `docs/aquitecture/backend-architecture.md` §1. The real backend address
 * belongs in `.env` / `.env.local`, never in a source file, so that changing
 * hosts never requires a code change.
 */
const DEFAULT_API_BASE_URL = 'http://localhost:8080';
const DEFAULT_API_VERSION = '/api/v1';
const DEFAULT_REQUEST_TIMEOUT_MS = 15000;

/** Port the backend listens on while developing (§1). */
const DEFAULT_DEV_API_PORT = '8080';

/**
 * Hostname of the development server that served this bundle, for example
 * `192.168.40.50` out of `192.168.40.50:8081`.
 *
 * `hostUri` is only present while running against `@expo/cli`.
 */
function readDevServerHostname(): string | null {
  const hostUri = Constants.expoConfig?.hostUri;

  if (typeof hostUri !== 'string' || hostUri.length === 0) {
    return null;
  }

  // `hostUri` can carry a path or a query (`host:port/--/path`), and an IPv6
  // host arrives bracketed (`[::1]:8081`).
  const authority = hostUri.split('/')[0].split('?')[0];
  const hostname = /^(\[[^\]]+\]|[^:]+)(?::\d+)?$/.exec(authority)?.[1];

  return hostname && hostname.length > 0 ? hostname : null;
}

/**
 * Resolves the backend base URL.
 *
 * Order of precedence:
 *  1. `EXPO_PUBLIC_API_BASE_URL`, which always wins — it is how staging and
 *     production are pointed at their own backends.
 *  2. In development on a device, the host that served the bundle. On a phone
 *     `localhost` is the phone itself, so a backend running on the development
 *     machine is unreachable under that name: every request fails with no
 *     response at all, while the same build works in a desktop browser. Reusing
 *     the Metro host removes that whole class of failure, and it follows the
 *     machine's address across networks without a per-developer env file.
 *  3. The documented `localhost` default.
 *
 * Web is deliberately excluded from step 2: `web.output` is `"server"`, so the
 * value must be identical on the server and in the browser or hydration would
 * mismatch — and there the browser and the backend already share a host.
 */
function resolveApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_BASE_URL;

  if (configured) {
    return configured;
  }

  if (__DEV__ && Platform.OS !== 'web') {
    const hostname = readDevServerHostname();
    const port = process.env.EXPO_PUBLIC_API_DEV_PORT || DEFAULT_DEV_API_PORT;

    if (hostname) {
      return `http://${hostname}:${port}`;
    }
  }

  return DEFAULT_API_BASE_URL;
}

export const API_BASE_URL = trimTrailingSlash(resolveApiBaseUrl());

export const API_VERSION = ensureLeadingSlash(
  process.env.EXPO_PUBLIC_API_VERSION || DEFAULT_API_VERSION
);

/** Fully qualified prefix for versioned endpoints, for example `http://localhost:8080/api/v1`. */
export const API_URL = `${API_BASE_URL}${API_VERSION}`;

export const REQUEST_TIMEOUT_MS = Number(
  process.env.EXPO_PUBLIC_REQUEST_TIMEOUT_MS || DEFAULT_REQUEST_TIMEOUT_MS
);

/**
 * Path used to ingest batches of GPS locations, relative to `API_URL`.
 *
 * IMPORTANT: the telemetry ingestion contract is NOT documented by the backend.
 * `docs/aquitecture/backend-architecture.md` §11 explicitly lists "Tracking and
 * GPS endpoints" and "Geolocation ingestion" as unconfirmed, and forbids
 * inventing them. This project therefore ships the full offline-first capture
 * and queueing pipeline, but refuses to transmit anything until the real path is
 * supplied through `EXPO_PUBLIC_TRACKING_SYNC_PATH`.
 *
 * When unset, locations are still captured, validated and persisted locally and
 * simply remain `pending` — no request is sent to a guessed URL and no record is
 * ever discarded.
 */
export const TRACKING_SYNC_PATH = process.env.EXPO_PUBLIC_TRACKING_SYNC_PATH || null;

export const IS_TRACKING_SYNC_CONFIGURED = TRACKING_SYNC_PATH !== null;

/** Number of location records sent per synchronization request. */
export const SYNC_BATCH_SIZE = Number(process.env.EXPO_PUBLIC_SYNC_BATCH_SIZE || 50);

/**
 * Attempts allowed per record before it is parked as `failed`.
 * Parked records are never deleted; a manual retry can revive them.
 */
export const SYNC_MAX_RETRIES = Number(process.env.EXPO_PUBLIC_SYNC_MAX_RETRIES || 8);

/** Interval of the periodic foreground synchronization sweep. */
export const SYNC_INTERVAL_MS = Number(process.env.EXPO_PUBLIC_SYNC_INTERVAL_MS || 60000);

/**
 * Days a successfully synchronized record is kept locally before cleanup.
 * Only `synced` records are ever eligible for deletion.
 */
export const SYNCED_RETENTION_DAYS = Number(process.env.EXPO_PUBLIC_SYNCED_RETENTION_DAYS || 7);

export interface EnvIssue {
  readonly level: 'warning' | 'error';
  readonly message: string;
}

/**
 * Loopback and private (RFC 1918) addresses, plus `10.0.2.2`, which is how an
 * Android emulator reaches its host. Plain HTTP to any of these stays inside the
 * development network, so it does not deserve the same warning as cleartext to
 * a host on the public internet.
 */
function isPrivateHost(url: string): boolean {
  return /^https?:\/\/(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|\[::1\])(:|\/|$)/.test(
    url
  );
}

/**
 * Validates configuration during application startup, as required by
 * `docs/development/security.md` §11. Returns issues instead of throwing so the
 * UI can surface them without blocking a developer running against localhost.
 */
export function validateEnvConfig(): EnvIssue[] {
  const issues: EnvIssue[] = [];

  if (!/^https?:\/\//.test(API_BASE_URL)) {
    issues.push({
      level: 'error',
      message: 'EXPO_PUBLIC_API_BASE_URL must be an absolute http(s) URL.',
    });
  }

  if (!__DEV__ && API_BASE_URL.startsWith('http://')) {
    issues.push({
      level: 'error',
      message: 'Production builds must use HTTPS for API communication.',
    });
  }

  if (__DEV__ && API_BASE_URL.startsWith('http://') && !isPrivateHost(API_BASE_URL)) {
    issues.push({
      level: 'warning',
      message: `Using plain HTTP against a host outside the local network (${API_BASE_URL}).`,
    });
  }

  if (!Number.isFinite(REQUEST_TIMEOUT_MS) || REQUEST_TIMEOUT_MS <= 0) {
    issues.push({ level: 'error', message: 'EXPO_PUBLIC_REQUEST_TIMEOUT_MS must be positive.' });
  }

  if (!Number.isFinite(SYNC_BATCH_SIZE) || SYNC_BATCH_SIZE <= 0) {
    issues.push({ level: 'error', message: 'EXPO_PUBLIC_SYNC_BATCH_SIZE must be positive.' });
  }

  if (!IS_TRACKING_SYNC_CONFIGURED) {
    issues.push({
      level: 'warning',
      message:
        'EXPO_PUBLIC_TRACKING_SYNC_PATH is not set. GPS locations are captured and stored ' +
        'locally but will not be transmitted until the backend ingestion contract is confirmed.',
    });
  }

  return issues;
}
