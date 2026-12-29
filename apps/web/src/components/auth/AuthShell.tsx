"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { LayoutGrid } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";
import { AUTH_ROUTES, directionBetween, useRipple } from "./auth-motion";

const TABS = [
  { href: "/login", label: "Sign in" },
  { href: "/register", label: "Sign up" },
  { href: "/forgot-password", label: "Reset" },
] as const;

/** Screens that get the glass card. Others (e.g. accept-invite) keep their own look. */
const CARD_ROUTES: string[] = [...AUTH_ROUTES, "/reset-password"];

function isLowPower(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return (
    (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency <= 2) ||
    (nav.deviceMemory !== undefined && nav.deviceMemory <= 2) ||
    nav.connection?.saveData === true
  );
}

/** Soft light that follows the pointer. Only transform + opacity change. */
function PointerGlow() {
  const reduce = useReducedMotion();
  const x = useMotionValue(-400);
  const y = useMotionValue(-400);
  const opacity = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 120, damping: 24, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 120, damping: 24, mass: 0.6 });

  useEffect(() => {
    if (reduce) return;
    // Touch devices and weak hardware keep the static orbs only.
    if (window.matchMedia("(pointer: coarse)").matches || isLowPower()) return;

    let frame = 0;
    let nx = 0;
    let ny = 0;
    const flush = () => {
      frame = 0;
      x.set(nx - 260);
      y.set(ny - 260);
      opacity.set(1);
    };
    const onMove = (e: PointerEvent) => {
      nx = e.clientX;
      ny = e.clientY;
      if (!frame) frame = requestAnimationFrame(flush); // at most one update per frame
    };
    const onLeave = () => opacity.set(0);

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [reduce, x, y, opacity]);

  return (
    <motion.div
      aria-hidden
      className="auth-glow pointer-events-none fixed left-0 top-0 size-[520px] rounded-full will-change-transform"
      style={{ x: sx, y: sy, opacity }}
    />
  );
}

/** Soft circle at the spot a link was pressed. */
function RippleLayer() {
  const ripple = useRipple();
  const reduce = useReducedMotion();
  if (!ripple || reduce) return null;
  return (
    <motion.span
      key={ripple.id}
      aria-hidden
      className="auth-ripple pointer-events-none fixed z-50 size-24 rounded-full"
      style={{ left: ripple.x - 48, top: ripple.y - 48 }}
      initial={{ scale: 0.2, opacity: 0.55 }}
      animate={{ scale: 3, opacity: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    />
  );
}

/** Tabs along the top edge of the card + a sweep bar that shows the route shift. */
function TopEdge({ pathname }: { pathname: string }) {
  // Remember where we came from ("adjust state while rendering" pattern).
  const [track, setTrack] = useState({ path: pathname, prev: pathname });
  if (track.path !== pathname) setTrack({ path: pathname, prev: track.path });
  const dir = directionBetween(track.prev, pathname);

  const active = TABS.findIndex((t) => t.href === pathname);
  if (active === -1) return null;

  return (
    <div className="relative px-5 pt-4">
      <div role="presentation" className="relative grid grid-cols-3 rounded-full bg-muted/60 p-1 text-xs font-medium">
        {TABS.map((t, i) => (
          <span
            key={t.href}
            className={cn(
              "relative z-10 select-none py-1.5 text-center",
              i === active ? "text-foreground" : "text-muted-foreground"
            )}
          >
            {i === active && (
              <motion.span
                layoutId="auth-pill"
                className="auth-pill absolute inset-0 -z-10 rounded-full"
                transition={{ type: "spring", stiffness: 520, damping: 38 }}
              />
            )}
            {t.label}
          </span>
        ))}
      </div>
      {/* Sweep: scaleX only, restarts on every route change */}
      <motion.span
        key={pathname}
        aria-hidden
        className="auth-sweep pointer-events-none absolute inset-x-0 top-0 h-0.5"
        style={{ transformOrigin: dir === 1 ? "left" : "right" }}
        initial={{ scaleX: 0, opacity: 1 }}
        animate={{ scaleX: 1, opacity: 0 }}
        transition={{
          scaleX: { duration: 0.24, ease: "easeOut" },
          opacity: { duration: 0.2, delay: 0.2 },
        }}
      />
    </div>
  );
}

export function AuthShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const withCard = CARD_ROUTES.includes(pathname);

  // Warm the three screens as soon as the shell shows (never blocks anything).
  useEffect(() => {
    AUTH_ROUTES.forEach((r) => router.prefetch(r));
  }, [router]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative isolate flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-background px-4 py-10">
        {/* Ambient background: static orbs, slow drift, faint grid */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="auth-orb auth-orb-a" />
          <div className="auth-orb auth-orb-b" />
          <div className="auth-orb auth-orb-c" />
          <div className="pf-grid absolute inset-0 opacity-60" />
        </div>
        <PointerGlow />
        <RippleLayer />

        <Link
          href="/"
          className="mb-6 flex items-center gap-2 rounded-md text-lg font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--auth-accent)]"
        >
          <span className="auth-logo grid size-8 place-items-center rounded-lg text-white">
            <LayoutGrid className="size-4" aria-hidden />
          </span>
          ProjectFlow
        </Link>

        {withCard ? (
          <div className="auth-card group relative w-full max-w-md">
            {/* Focus ring + elevation: opacity / transform only */}
            <div aria-hidden className="auth-card-ring pointer-events-none absolute -inset-px rounded-[1.4rem]" />
            <div className="auth-card-body relative overflow-hidden rounded-[1.4rem]">
              <TopEdge pathname={pathname} />
              {children}
            </div>
          </div>
        ) : (
          <div className="w-full max-w-md">{children}</div>
        )}
      </div>
    </MotionConfig>
  );
}