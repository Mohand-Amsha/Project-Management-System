"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";

const subscribe = () => () => {};

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  // false on the server, true in the browser. The real theme is only known
  // in the browser, so we wait for it before showing the Sun/Moon icon.
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => {
        // Fade the colours instead of snapping (skipped for people who asked for less motion)
        const root = document.documentElement;
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          root.classList.add("theme-fade");
          window.setTimeout(() => root.classList.remove("theme-fade"), 600);
        }
        setTheme(isDark ? "light" : "dark");
      }}      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-label="Toggle light and dark mode"
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}