import { ContractError } from '@/core/api/errors';
import { isRecord, readFirstString, unwrapData } from '@/core/api/types';

import {
  DEFAULT_ROLE,
  isUserRole,
  type AuthenticatedUser,
  type Session,
  type UserRole,
} from '../../domain/entities/user';

/**
 * Login/me response parsers.
 *
 * Backend responses are treated as untrusted external data
 * (`docs/references/networking.md` §9). Only the paths the Postman collection
 * actually reads are relied upon:
 *   data.token, data.user.company_id, data.user.role
 *
 * Both `snake_case` and `camelCase` spellings are accepted because the exact
 * Go DTO casing is unconfirmed; this costs nothing and avoids guessing wrong.
 */

export interface LoginRequestDto {
  readonly email: string;
  readonly password: string;
}

function parseRole(source: Record<string, unknown>): UserRole {
  const raw = readFirstString(source, ['role', 'user_role', 'userRole']);
  // An unknown or missing role falls back to the least privileged value rather
  // than failing the login: role only shapes the UI, never authorization.
  return isUserRole(raw) ? raw : DEFAULT_ROLE;
}

function parseUser(
  payload: unknown,
  fallbackIdentityKey: string | null
): AuthenticatedUser {
  const source = isRecord(payload) ? payload : {};

  const id = readFirstString(source, ['id', 'user_id', 'userId', 'uuid']);
  const email = readFirstString(source, ['email', 'user_email', 'userEmail']);
  const name = readFirstString(source, ['name', 'full_name', 'fullName', 'admin_name']);
  const companyId = readFirstString(source, ['company_id', 'companyId']);

  const identityKey = id ?? email ?? fallbackIdentityKey;

  if (!identityKey) {
    // Without any identity the app cannot scope offline records to an account,
    // and mixing accounts is explicitly forbidden (§12.11). Fail loudly.
    throw new ContractError(
      'user',
      'Authentication response contained no user identifier or email'
    );
  }

  return { identityKey, id, email, name, role: parseRole(source), companyId };
}

/** Extracts the bearer token and user from a login response. */
export function parseLoginResponse(payload: unknown, loginEmail: string): Session {
  const data = unwrapData(payload);

  if (!isRecord(data)) {
    throw new ContractError('data', 'Authentication response had an unexpected shape');
  }

  const token = readFirstString(data, ['token', 'access_token', 'accessToken']);

  if (!token) {
    throw new ContractError('token', 'Authentication response contained no token');
  }

  const userPayload = isRecord(data.user) ? data.user : data;

  return { token, user: parseUser(userPayload, loginEmail) };
}

/** Parses `GET /auth/me`, whose envelope may or may not wrap the user. */
export function parseCurrentUserResponse(
  payload: unknown,
  fallbackIdentityKey: string | null
): AuthenticatedUser {
  const data = unwrapData(payload);

  if (!isRecord(data)) {
    throw new ContractError('data', 'User response had an unexpected shape');
  }

  const userPayload = isRecord(data.user) ? data.user : data;
  return parseUser(userPayload, fallbackIdentityKey);
}
