/**
 * Application-level error model.
 *
 * Axios/HTTP details are normalized here exactly once so that features never
 * inspect status codes themselves, and so that nothing technical leaks into the
 * UI. Only the status codes documented in
 * `docs/aquitecture/backend-architecture.md` §10 are mapped.
 */

export type ApiErrorKind =
  | 'network'
  | 'timeout'
  | 'unauthorized'
  | 'forbidden'
  | 'notFound'
  | 'conflict'
  | 'validation'
  | 'server'
  | 'unavailable'
  | 'unknown';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  /** True when retrying the same request later could reasonably succeed. */
  readonly isRetryable: boolean;

  constructor(kind: ApiErrorKind, message: string, status: number | null, isRetryable: boolean) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.isRetryable = isRetryable;
  }
}

const RETRYABLE_KINDS: ReadonlySet<ApiErrorKind> = new Set<ApiErrorKind>([
  'network',
  'timeout',
  'server',
  'unavailable',
]);

export function createApiError(
  kind: ApiErrorKind,
  message: string,
  status: number | null = null
): ApiError {
  return new ApiError(kind, message, status, RETRYABLE_KINDS.has(kind));
}

export function kindFromStatus(status: number): ApiErrorKind {
  switch (status) {
    case 401:
      return 'unauthorized';
    case 403:
      return 'forbidden';
    case 404:
      return 'notFound';
    case 409:
      return 'conflict';
    case 422:
      return 'validation';
    case 503:
      return 'unavailable';
    default:
      if (status >= 500) return 'server';
      if (status >= 400) return 'validation';
      return 'unknown';
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/**
 * User-facing copy. Deliberately free of stack traces, server details and
 * payloads, per `docs/development/security.md` §8.
 */
export function toUserMessage(error: unknown): string {
  if (!isApiError(error)) {
    return 'Ocurrió un error inesperado. Intenta nuevamente.';
  }

  switch (error.kind) {
    case 'network':
      return 'Sin conexión con el servidor. Verifica tu conexión a Internet.';
    case 'timeout':
      return 'La solicitud tardó demasiado. Intenta nuevamente.';
    case 'unauthorized':
      return 'Credenciales inválidas o sesión expirada.';
    case 'forbidden':
      return 'No tienes permisos para realizar esta operación.';
    case 'notFound':
      return 'No se encontró el recurso solicitado.';
    case 'conflict':
      return 'El recurso ya existe o está en conflicto con otro registro.';
    case 'validation':
      return 'Los datos enviados no son válidos. Revisa la información.';
    case 'unavailable':
      return 'El servicio no está disponible en este momento.';
    case 'server':
      return 'El servidor presentó un problema. Intenta más tarde.';
    default:
      return 'Ocurrió un error inesperado. Intenta nuevamente.';
  }
}

/**
 * Raised when a backend payload does not match what the application needs.
 * Kept separate from transport errors: retrying will not fix it.
 */
export class ContractError extends Error {
  readonly field: string;

  constructor(field: string, message: string) {
    super(message);
    this.name = 'ContractError';
    this.field = field;
  }
}
