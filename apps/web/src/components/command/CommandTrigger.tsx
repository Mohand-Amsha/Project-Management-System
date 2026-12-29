"use client";

import { Search } from "lucide-react";
import { useSyncExternalStore } from "react";

import { openPalette } from "@/components/command/palette-events";

const noop = () => () => {};
// "⌘" on Apple devices, "Ctrl" elsewhere; empty on the server so both renders match
const modifier = () => (/Mac|iPhone|iPad/i.test(navigator.platform) ? "⌘" : "Ctrl");

/** The search-looking button in the top bar. Opens the command palette. */
export function CommandTrigger() {
  const key = useSyncExternalStore(noop, modifier, () => "");

  return (
    <button
      type="button"
      onClick={openPalette}
      aria-label="Open command palette"
      aria-keyshortcuts="Control+K Meta+K"
      className="inline-flex h-9 items-center gap-2 rounded-xl border border-border bg-background px-2.5 text-sm text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring md:w-56"
    >
      <Search className="size-4 shrink-0" aria-hidden />
      <span className="hidden flex-1 text-left md:inline">Search or jump to…</span>
      {key && (
        <kbd className="hidden rounded border border-border bg-card px-1.5 font-sans text-[11px] leading-5 md:inline">
          {key} K
        </kbd>
      )}
    </button>
  );
}