import type { AuthenticatedUser, Credentials, Session } from '../../domain/entities/user';
import type { AuthRepository } from '../../domain/repositories/auth.repository';
import { authRemoteDataSource } from '../datasources/auth.remote.datasource';
import { parseCurrentUserResponse, parseLoginResponse } from '../dto/auth.dto';

/**
 * `AuthRepository` implementation.
 *
 * Note that it does not store the token: persistence is a session concern,
 * handled by the auth store so that logout and token writes happen in one place.
 */
export const authRepository: AuthRepository = {
  async signIn(credentials: Credentials): Promise<Session> {
    const payload = await authRemoteDataSource.login({
      email: credentials.email,
      password: credentials.password,
    });

    return parseLoginResponse(payload, credentials.email);
  },

  async getCurrentUser(fallbackIdentityKey: string | null): Promise<AuthenticatedUser> {
    const payload = await authRemoteDataSource.me();
    return parseCurrentUserResponse(payload, fallbackIdentityKey);
  },
};
