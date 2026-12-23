/**
 * Authentication domain entities.
 *
 * Only two user fields are actually confirmed by the API documentation: the
 * Postman collection reads `data.user.company_id` and `data.user.role`
 * (`backend-architecture.md` §3.2). The complete user DTO is listed as
 * unconfirmed in §11, so everything else is optional here rather than invented.
 */

export const USER_ROLES = ['platform_admin', 'company_admin', 'operator'] as const;

export type UserRole = (typeof USER_ROLES)[number];

export interface AuthenticatedUser {
  /**
   * Stable local identity key used to scope offline records to an account.
   *
   * The backend user id is used when the response provides one; otherwise it
   * falls back to the normalized login email, which is always known because the
   * user just typed it. This exists so that queued GPS records can never be
   * attributed to the wrong account, even while the user DTO is unconfirmed.
   */
  readonly identityKey: string;
  /** Backend user id, when the response includes one. */
  readonly id: string | null;
  readonly email: string | null;
  readonly name: string | null;
  /**
   * Role reported by the backend, defaulting to the least privileged value.
   * Used only to adapt navigation and UI: it is never a security boundary
   * (`security.md` §6).
   */
  readonly role: UserRole;
  /**
   * Company reported by the backend. Informational only — per
   * `backend-architecture.md` §7 the client must never send it as proof of
   * access, and the token alone determines the tenant.
   */
  readonly companyId: string | null;
}

export interface Session {
  readonly token: string;
  readonly user: AuthenticatedUser;
}

export interface Credentials {
  readonly email: string;
  readonly password: string;
}

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && (USER_ROLES as readonly string[]).includes(value);
}

/** Least-privilege default when the backend omits or reports an unknown role. */
export const DEFAULT_ROLE: UserRole = 'operator';

export function describeRole(role: UserRole): string {
  switch (role) {
    case 'platform_admin':
      return 'Administrador de plataforma';
    case 'company_admin':
      return 'Administrador de empresa';
    case 'operator':
      return 'Operador';
  }
}

