import axios from "axios";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { setSessionEndedHandler } from "@/lib/api";
import { authService, type RegisterPayload } from "@/services/auth.service";
import { tokenStorage } from "@/lib/storage";
import type { User } from "@/types/api";
/**
 * loading   - checking the saved session
 * signedOut - show the login screen
 * signedIn  - show the app
 * offline   - there is a saved session, but the server could not be reached
 */
type Status = "loading" | "signedOut" | "signedIn" | "offline";

interface AuthContextValue {
  status: Status;
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  retry: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<User | null>(null);
  const [attempt, setAttempt] = useState(0);

  // When the API layer decides the session is over (refresh token rejected), go back to login
  useEffect(() => {
    setSessionEndedHandler(() => {
      queryClient.clear();
      setUser(null);
      setStatus("signedOut");
    });
    return () => setSessionEndedHandler(null);
  }, [queryClient]);

  // On start: is there a saved session? If so, load who it belongs to.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const refreshToken = await tokenStorage.getRefresh();
      if (!refreshToken) {
        if (!cancelled) setStatus("signedOut");
        return;
      }
      try {
        const me = await authService.me();
        if (cancelled) return;
        setUser(me);
        setStatus("signedIn");
      } catch (err) {
        if (cancelled) return;
        // 401 / 403: the saved session is no good. Anything else is a connection problem.
        const rejected = axios.isAxiosError(err) && (err.response?.status === 401 || err.response?.status === 403);
        setStatus(rejected ? "signedOut" : "offline");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await authService.login({ email: email.trim().toLowerCase(), password });
    await tokenStorage.set(result.accessToken, result.refreshToken);
    setUser(result.user);
    setStatus("signedIn");
  }, []);

  
  const register = useCallback(async (payload: RegisterPayload) => {
    const result = await authService.register({
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      organizationName: payload.organizationName.trim(),
    });
    await tokenStorage.set(result.accessToken, result.refreshToken);
    setUser(result.user);
    setStatus("signedIn");
  }, []);

  const logout = useCallback(async () => {
    await tokenStorage.clear();
    queryClient.clear();
    setUser(null);
    setStatus("signedOut");
  }, [queryClient]);

  const retry = useCallback(() => {
    setStatus("loading");
    setAttempt((n) => n + 1);
  }, []);

  const value = useMemo(() => ({ status, user, login, register, logout, retry }), [status, user, login, register, logout, retry]);  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}