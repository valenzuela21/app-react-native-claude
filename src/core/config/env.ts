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

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

function ensureLeadingSlash(value: string): string {
  return value.startsWith('/') ? value : `/${value}`;
}

/** Development default documented in `docs/aquitecture/backend-architecture.md`. */
const DEFAULT_API_BASE_URL = 'http://localhost:8080';
const DEFAULT_API_VERSION = '/api/v1';
const DEFAULT_REQUEST_TIMEOUT_MS = 15000;

export const API_BASE_URL = trimTrailingSlash(
  process.env.EXPO_PUBLIC_API_BASE_URL || DEFAULT_API_BASE_URL
);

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

  const isLoopback = /^https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:|$)/.test(API_BASE_URL);

  if (!__DEV__ && API_BASE_URL.startsWith('http://')) {
    issues.push({
      level: 'error',
      message: 'Production builds must use HTTPS for API communication.',
    });
  }

  if (__DEV__ && API_BASE_URL.startsWith('http://') && !isLoopback) {
    issues.push({
      level: 'warning',
      message: `Using plain HTTP against a non-local host (${API_BASE_URL}).`,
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
