import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios";

import { API_URL } from "./config";
import { tokenStorage } from "./storage";

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  count?: number;
}

export const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

// ---------- Attach the access token ----------
api.interceptors.request.use(async (config) => {
  const token = await tokenStorage.getAccess();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ---------- Token refresh (same rules as the web app) ----------
// A separate client WITHOUT interceptors, so a failing refresh can never trigger another refresh.
const refreshClient = axios.create({ baseURL: API_URL, timeout: 15000 });

let refreshInFlight: Promise<string | null> | null = null;

/**
 * Trades the refresh token for a new pair of tokens and saves them.
 * Returns the new access token, or null when the session is really over.
 * Several requests can fail at once; they all wait for ONE refresh call.
 * Network problems are thrown, not treated as "logged out", so a weak connection never signs you out.
 */
export function refreshSession(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const refreshToken = await tokenStorage.getRefresh();
      if (!refreshToken) return null;
      try {
        const { data } = await refreshClient.post<ApiResponse<{ accessToken: string; refreshToken: string }>>(
          "/api/auth/refresh",
          { refreshToken }
        );
        await tokenStorage.set(data.data.accessToken, data.data.refreshToken);
        return data.data.accessToken;
      } catch (err) {
        // The server answered "no": the session is over
        if (axios.isAxiosError(err) && err.response && err.response.status < 500) return null;
        throw err;
      }
    })().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

// The app registers what should happen when the session ends (go back to the login screen)
let onSessionEnded: (() => void) | null = null;
export const setSessionEndedHandler = (handler: (() => void) | null): void => {
  onSessionEnded = handler;
};

const endSession = async (): Promise<void> => {
  await tokenStorage.clear();
  onSessionEnded?.();
};

// Sign-in style calls answer 401 for "wrong password": that is not an expired session
const isAuthCall = (url?: string): boolean => !!url && /\/api\/auth\/(login|register|accept-invite|refresh)/.test(url);

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

// ---------- On 401: refresh once, then retry ----------
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;

    if (error.response?.status === 401 && original && !isAuthCall(original.url)) {
      if (!original._retried) {
        original._retried = true;
        const newToken = await refreshSession(); // a network error here rejects the request without logging out
        if (newToken) {
          original.headers.Authorization = `Bearer ${newToken}`;
          return api(original);
        }
      }
      await endSession();
    }
    return Promise.reject(error);
  }
);

// ---------- Friendly error text ----------
export const getApiErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    // No response at all: the phone could not reach the backend
    if (!error.response) {
      return __DEV__
        ? `Can't reach the server at ${API_URL}. Is the backend running, and is your phone on the same Wi-Fi as your Mac?`
        : "Can't reach the server. Check your connection and try again.";
    }
    return (error.response.data as { message?: string })?.message || error.message || "Something went wrong";
  }
  if (error instanceof Error) return error.message;
  return "Something went wrong";
};