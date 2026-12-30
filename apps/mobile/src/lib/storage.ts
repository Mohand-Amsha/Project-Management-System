import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const ACCESS_KEY = "pm_access_token";
const REFRESH_KEY = "pm_refresh_token";

/**
 * On a phone, tokens live in secure storage (Keychain on iOS, Keystore on Android).
 * The browser has neither, so the web preview falls back to localStorage.
 * That fallback is for development only.
 */
const isWeb = Platform.OS === "web";

async function getItem(key: string): Promise<string | null> {
  if (isWeb) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }
  return SecureStore.getItemAsync(key);
}

async function setItem(key: string, value: string): Promise<void> {
  if (isWeb) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      /* storage blocked: the session just won't persist */
    }
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function removeItem(key: string): Promise<void> {
  if (isWeb) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export const tokenStorage = {
  getAccess: (): Promise<string | null> => getItem(ACCESS_KEY),
  getRefresh: (): Promise<string | null> => getItem(REFRESH_KEY),
  set: async (accessToken: string, refreshToken: string): Promise<void> => {
    await Promise.all([setItem(ACCESS_KEY, accessToken), setItem(REFRESH_KEY, refreshToken)]);
  },
  clear: async (): Promise<void> => {
    await Promise.all([removeItem(ACCESS_KEY), removeItem(REFRESH_KEY)]);
  },
};