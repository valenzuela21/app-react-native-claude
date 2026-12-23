import type { Credentials, Session } from '../entities/user';
import type { AuthRepository } from '../repositories/auth.repository';

/**
 * Sign-in use case.
 *
 * Input validation is intentionally minimal: `security.md` §9 forbids inventing
 * validation rules the backend has not defined, so only presence and a basic
 * email shape are checked. Password policy belongs to the backend.
 */

export class CredentialsValidationError extends Error {
  readonly field: 'email' | 'password';

  constructor(field: 'email' | 'password', message: string) {
    super(message);
    this.name = 'CredentialsValidationError';
    this.field = field;
  }
}

/** Deliberately permissive: rejects obvious typos, not unusual-but-valid addresses. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateCredentials(credentials: Credentials): Credentials {
  const email = normalizeEmail(credentials.email);

  if (email.length === 0) {
    throw new CredentialsValidationError('email', 'Ingresa tu correo electrónico.');
  }

  if (!EMAIL_PATTERN.test(email)) {
    throw new CredentialsValidationError('email', 'El correo electrónico no es válido.');
  }

  if (credentials.password.length === 0) {
    throw new CredentialsValidationError('password', 'Ingresa tu contraseña.');
  }

  // The password is passed through untrimmed: leading and trailing spaces may be
  // intentional, and the backend defines the policy.
  return { email, password: credentials.password };
}

export async function signIn(
  repository: AuthRepository,
  credentials: Credentials
): Promise<Session> {
  return repository.signIn(validateCredentials(credentials));
}
