import type { AuthenticatedUser, Credentials, Session } from '../entities/user';

/**
 * Repository contract for authentication.
 * Defined by the domain and implemented in the data layer.
 */
export interface AuthRepository {
  /** Authenticates and returns the session. Does not persist anything. */
  signIn(credentials: Credentials): Promise<Session>;

  /** Resolves the user associated with the currently stored token. */
  getCurrentUser(fallbackIdentityKey: string | null): Promise<AuthenticatedUser>;
}
