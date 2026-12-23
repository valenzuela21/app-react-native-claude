import { create } from 'zustand';

import { setUnauthorizedListener } from '@/core/api/interceptors';
import { toUserMessage } from '@/core/api/errors';
import { tokenStorage } from '@/core/storage/token.storage';
import { authRepository } from '@/features/auth/data/repositories/auth.repository.impl';
import type { AuthenticatedUser, Credentials } from '@/features/auth/domain/entities/user';
import {
  CredentialsValidationError,
  signIn as signInUseCase,
} from '@/features/auth/domain/usecases/signIn';

/**
 * Session state.
 *
 * This store is the single owner of the authentication token's lifecycle:
 * writing it to secure storage on sign-in and clearing it on sign-out or on a
 * rejected token. Keeping that in one place is what makes "clear the session on
 * logout" (`security.md` §3) verifiable.
 *
 * Policy for queued GPS records on logout (`system-architecture.md` §12.11):
 * records are kept on disk, scoped to the signing-out user's `identityKey`, and
 * are not transmitted while no session exists. They resume when that same user
 * signs in again. They are never deleted at logout — discarding unacknowledged
 * location data is forbidden by §12.10 — and they can never be attributed to a
 * different account because every query filters by `identityKey`.
 */

export type AuthStatus = 'restoring' | 'authenticated' | 'unauthenticated';

interface AuthState {
  status: AuthStatus;
  user: AuthenticatedUser | null;
  /** User-facing error for the login form. Never contains technical detail. */
  error: string | null;
  /** Field to highlight when validation failed locally. */
  errorField: 'email' | 'password' | null;
  isSubmitting: boolean;

  restore: () => Promise<void>;
  signIn: (credentials: Credentials) => Promise<boolean>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'restoring',
  user: null,
  error: null,
  errorField: null,
  isSubmitting: false,

  /**
   * Restores a session from secure storage on startup.
   *
   * The token is validated against `GET /auth/me` rather than trusted blindly,
   * because no expiry or refresh mechanism is documented
   * (`backend-architecture.md` §6): asking the backend is the only reliable way
   * to know whether the stored token still works.
   */
  async restore() {
    const token = await tokenStorage.getAccessToken();

    if (!token) {
      set({ status: 'unauthenticated', user: null });
      return;
    }

    try {
      const user = await authRepository.getCurrentUser(null);
      set({ status: 'authenticated', user });
    } catch {
      // Either the token is no longer accepted or the user DTO is unusable.
      // Both mean "no usable session": clear it instead of half-signing-in.
      await tokenStorage.clear();
      set({ status: 'unauthenticated', user: null });
    }
  },

  async signIn(credentials: Credentials) {
    if (get().isSubmitting) {
      return false;
    }

    set({ isSubmitting: true, error: null, errorField: null });

    try {
      const session = await signInUseCase(authRepository, credentials);

      // Persist before announcing the session, so the request interceptor can
      // already attach the token to anything the new screens fire immediately.
      await tokenStorage.setAccessToken(session.token);

      set({
        status: 'authenticated',
        user: session.user,
        isSubmitting: false,
        error: null,
        errorField: null,
      });

      return true;
    } catch (error) {
      if (error instanceof CredentialsValidationError) {
        set({ isSubmitting: false, error: error.message, errorField: error.field });
        return false;
      }

      set({ isSubmitting: false, error: toUserMessage(error), errorField: null });
      return false;
    }
  },

  async signOut() {
    // Clear the token first: even if state updates were interrupted, no further
    // request can authenticate.
    await tokenStorage.clear();
    set({ status: 'unauthenticated', user: null, error: null, errorField: null });
  },

  clearError() {
    set({ error: null, errorField: null });
  },
}));

/**
 * Reacts to a token the backend no longer accepts. Registered once at module
 * load so a 401 from any request ends the session exactly once, which is what
 * prevents the unauthorized retry loop warned about in `security.md` §13.
 */
setUnauthorizedListener(() => {
  const { status } = useAuthStore.getState();

  if (status === 'unauthenticated') {
    return;
  }

  void useAuthStore.getState().signOut();
});
