import type { TokenStorage } from './token.storage.types';

/**
 * Web token storage.
 *
 * `expo-secure-store` has no web implementation, and
 * `docs/development/security.md` §4 rules out plain-text storage for JWTs.
 * `localStorage` and `sessionStorage` are both plain text and readable by any
 * script on the origin, so neither is used.
 *
 * The token therefore lives in memory only: it is lost on reload and the user
 * signs in again. That is a deliberate trade-off — reduced convenience on web
 * in exchange for never writing a bearer token to disk. It is also SSR-safe,
 * since nothing here touches `window` or `document`.
 *
 * To make web sessions survive a reload, the backend must issue an
 * HttpOnly + Secure + SameSite cookie; that cannot be done from client code.
 */

let accessToken: string | null = null;

export const tokenStorage: TokenStorage = {
  async getAccessToken() {
    return accessToken;
  },

  async setAccessToken(token: string) {
    accessToken = token;
  },

  async clear() {
    accessToken = null;
  },

  isPersistent: false,
};
