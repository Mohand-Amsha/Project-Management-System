import { useSyncExternalStore } from "react";

/** The three screens that take part in the directional transitions. */
export const AUTH_ROUTES = ["/login", "/register", "/forgot-password"] as const;

export type AuthCue = "to-register" | "to-login" | "to-forgot" | "from-forgot" | "none";

/** Which cue to play when going from one path to another. */
export function cueFor(from: string | null, to: string): AuthCue {
  if (!from || from === to) return "none";
  if (to === "/register") return "to-register";
  if (to === "/forgot-password") return "to-forgot";
  if (to === "/login") return from === "/forgot-password" ? "from-forgot" : "to-login";
  return "none";
}

/** -1 = moving left in the tab order, 1 = moving right. */
export function directionBetween(from: string, to: string): 1 | -1 {
  const a = AUTH_ROUTES.indexOf(from as (typeof AUTH_ROUTES)[number]);
  const b = AUTH_ROUTES.indexOf(to as (typeof AUTH_ROUTES)[number]);
  return b >= a ? 1 : -1;
}

/* ---------- Announced cue (set by a link just before navigating) ---------- */

interface Announcement {
  target: string;
  cue: AuthCue;
  at: number;
}

let announcement: Announcement | null = null;
let lastPath: string | null = null;

/** A link calls this on press so the next page knows how it was reached. */
export function announceCue(target: string, cue: AuthCue) {
  announcement = { target, cue, at: Date.now() };
}

/**
 * Works out the cue for a page that just mounted.
 * Reads only (safe to call twice in StrictMode): an announced cue wins,
 * otherwise we compare with the previously shown path (browser back/forward).
 */
export function resolveCue(pathname: string): AuthCue {
  if (announcement && announcement.target === pathname && Date.now() - announcement.at < 3000) {
    return announcement.cue;
  }
  return cueFor(lastPath, pathname);
}

export function rememberPath(pathname: string) {
  lastPath = pathname;
}

/* ---------- Ripple (a soft circle where the link was pressed) ---------- */

export interface Ripple {
  id: number;
  x: number;
  y: number;
}

let ripple: Ripple | null = null;
const listeners = new Set<() => void>();

export function fireRipple(x: number, y: number) {
  ripple = { id: (ripple?.id ?? 0) + 1, x, y };
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useRipple(): Ripple | null {
  return useSyncExternalStore(
    subscribe,
    () => ripple,
    () => null
  );
}