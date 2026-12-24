import * as SecureStore from 'expo-secure-store';

const key = 'careermatch.web.refresh.v1';
const options: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

/** Only the refresh token is persisted; access tokens remain in memory. */
export const secureTokenStorage = {
  get: () => SecureStore.getItemAsync(key, options),
  set: (token: string) => SecureStore.setItemAsync(key, token, options),
  clear: () => SecureStore.deleteItemAsync(key, options),
};
