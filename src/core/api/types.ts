/**
 * Shared API payload helpers.
 *
 * The Postman collection reads values such as `data.token` and
 * `data.user.company_id`, so responses are known to be wrapped in a `data`
 * envelope. The rest of the envelope — and the pagination shape — is listed as
 * unconfirmed in `docs/aquitecture/backend-architecture.md` §11, so nothing
 * beyond `data` is assumed here.
 *
 * Everything inbound is typed as `unknown` and must pass through an explicit
 * parser before becoming a domain entity. TypeScript interfaces do not validate
 * runtime responses (`docs/references/networking.md` §9).
 */

/** Narrows an unknown value to a plain object without asserting its fields. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Extracts the `data` member when present, otherwise returns the payload
 * itself. This tolerates endpoints that answer unwrapped bodies without
 * guessing a wrapper that may not exist.
 */
export function unwrapData(payload: unknown): unknown {
  if (isRecord(payload) && 'data' in payload) {
    return payload.data;
  }
  return payload;
}

export function readString(source: Record<string, unknown>, key: string): string | null {
  const value = source[key];
  return typeof value === 'string' && value.length > 0 ? value : null;
}

export function readNumber(source: Record<string, unknown>, key: string): number | null {
  const value = source[key];

  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  // Go's encoding/json may emit numeric values as strings depending on the DTO.
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

/**
 * Reads the first key that is present, which lets a parser accept both
 * `snake_case` and `camelCase` without committing to one unconfirmed spelling.
 */
export function readFirstString(
  source: Record<string, unknown>,
  keys: readonly string[]
): string | null {
  for (const key of keys) {
    const value = readString(source, key);
    if (value !== null) return value;
  }
  return null;
}

export function readBoolean(source: Record<string, unknown>, key: string): boolean | null {
  const value = source[key];

  if (typeof value === 'boolean') {
    return value;
  }

  // Go's encoding/json may emit booleans as strings depending on the DTO.
  if (value === 'true') return true;
  if (value === 'false') return false;

  return null;
}

export function readFirstBoolean(
  source: Record<string, unknown>,
  keys: readonly string[]
): boolean | null {
  for (const key of keys) {
    const value = readBoolean(source, key);
    if (value !== null) return value;
  }
  return null;
}

export function readFirstNumber(
  source: Record<string, unknown>,
  keys: readonly string[]
): number | null {
  for (const key of keys) {
    const value = readNumber(source, key);
    if (value !== null) return value;
  }
  return null;
}

/**
 * Finds an array of records inside an unconfirmed list envelope.
 *
 * The pagination structure is unconfirmed, so this checks the payload itself
 * and the common container keys rather than assuming one shape.
 */
export function findRecordArray(payload: unknown): Record<string, unknown>[] | null {
  if (Array.isArray(payload)) {
    return payload.filter(isRecord);
  }

  if (!isRecord(payload)) {
    return null;
  }

  for (const key of ['items', 'results', 'records', 'data']) {
    const candidate = payload[key];
    if (Array.isArray(candidate)) {
      return candidate.filter(isRecord);
    }
  }

  return null;
}
