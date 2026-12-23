/**
 * Contract shared by the native and web token storage implementations.
 * Kept in its own module so both platform files and their consumers agree on
 * the same type without importing each other.
 */
export interface TokenStorage {
  getAccessToken(): Promise<string | null>;
  setAccessToken(token: string): Promise<void>;
  clear(): Promise<void>;
  /**
   * Whether the token survives an application restart. False on web, where the
   * token is held in memory only.
   */
  readonly isPersistent: boolean;
}
