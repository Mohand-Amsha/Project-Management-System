import axios, { AxiosError, AxiosInstance , InternalAxiosRequestConfig } from "axios";
import { tokenStorage } from "./auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5050";

export const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

// ---------- Request interceptor: attach token ----------
api.interceptors.request.use(
  (config) => {
    const token = tokenStorage.getAccess();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ---------- Token refresh ----------
// A separate axios instance with NO interceptors, so a failing refresh can never trigger another refresh.
const refreshClient = axios.create({ baseURL: API_URL, timeout: 15000 });

let refreshInFlight: Promise<string | null> | null = null;

/**
 * Trades the refresh token for a new pair of tokens and saves them.
 * Returns the new access token, or null when the session is really over (no or rejected refresh token).
 * Several requests can fail at the same moment; they all wait for ONE refresh call.
 * Network problems are thrown (not treated as "logged out"), so a bad connection never signs you out.
 */
export function refreshSession(): Promise<string | null> {
  const refreshToken = tokenStorage.getRefresh();
  if (!refreshToken) return Promise.resolve(null);

  if (!refreshInFlight) {
    refreshInFlight = refreshClient
      .post<ApiResponse<{ accessToken: string; refreshToken: string }>>("/api/auth/refresh", { refreshToken })
      .then(({ data }) => {
        tokenStorage.set(data.data.accessToken, data.data.refreshToken);
        return data.data.accessToken;
      })
      .catch((err) => {
        // The server answered "no": the session is over
        if (axios.isAxiosError(err) && err.response && err.response.status < 500) return null;
        throw err;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

const endSession = (): void => {
  tokenStorage.clear();
  // Only redirect if we're in the browser and not already on login/register
  if (typeof window !== "undefined") {
    const path = window.location.pathname;
    if (!path.startsWith("/login") && !path.startsWith("/register")) {
      window.location.href = "/login";
    }
  }
};

// Sign-in style calls answer 401 for "wrong password": that is not an expired session
const isAuthCall = (url?: string): boolean =>
  !!url && /\/api\/auth\/(login|register|accept-invite|refresh)/.test(url);

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

// ---------- Response interceptor: on 401, refresh once and retry ----------
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;

    if (error.response?.status === 401 && original && !isAuthCall(original.url)) {
      if (!original._retried) {
        original._retried = true;
        const newToken = await refreshSession(); // a network error here rejects the request, without logging out
        if (newToken) {
          original.headers.Authorization = `Bearer ${newToken}`;
          return api(original);
        }
      }
      endSession();
    }
    return Promise.reject(error);
  }
);


// ---------- Error helper: extract message from API response ----------
export const getApiErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    return (
      (error.response?.data as { message?: string })?.message ||
      error.message ||
      "Something went wrong"
    );
  }
  if (error instanceof Error) return error.message;
  return "Something went wrong";
};

// ---------- Response type ----------
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  count?: number;
}