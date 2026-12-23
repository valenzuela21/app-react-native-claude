import * as SecureStore from 'expo-secure-store';

import type { TokenStorage } from './token.storage.types';

/**
 * Native token storage backed by platform secure storage:
 * Android Keystore-encrypted SharedPreferences, iOS Keychain.
 *
 * `docs/development/security.md` §4 forbids AsyncStorage for JWTs, so nothing
 * here touches ordinary key-value storage.
 */

const ACCESS_TOKEN_KEY = 'fleet.access_token';
const KEYCHAIN_SERVICE = 'fleet-monitoring';

const options: SecureStore.SecureStoreOptions = {
  keychainService: KEYCHAIN_SERVICE,
  // The sync scheduler must be able to read the token after a device restart
  // while the app runs in the background, so the entry has to survive a locked
  // device. It is still unavailable before the first unlock.
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
};

export const tokenStorage: TokenStorage = {
  async getAccessToken() {
    try {
      return await SecureStore.getItemAsync(ACCESS_TOKEN_KEY, options);
    } catch {
      // A read failure must never be reported as "a token exists". Treat it as
      // a signed-out session rather than crashing the request pipeline.
      return null;
    }
  },

  async setAccessToken(token: string) {
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, token, options);
  },

  async clear() {
    try {
      await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY, options);
    } catch {
      // Deleting a missing entry is not an error worth surfacing during logout.
    }
  },

  isPersistent: true,
};
