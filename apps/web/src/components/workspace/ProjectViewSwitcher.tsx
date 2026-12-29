"use client";

import { LayoutGroup, motion } from "framer-motion";
import {
  CalendarDays,
  CalendarRange,
  Grid2x2,
  KanbanSquare,
  List,
  Map,
  Target,
  type LucideIcon,
} from "lucide-react";
import { Fragment } from "react";

import { cn } from "@/lib/utils";

export type ProjectView = "board" | "focus" | "matrix" | "roadmap" | "list" | "timeline" | "calendar";

interface Tab {
  value: ProjectView;
  label: string;
  /** Longer name for the tooltip */
  title: string;
  icon: LucideIcon;
}

const MAIN: Tab[] = [
  { value: "board", label: "Board", title: "Board", icon: KanbanSquare },
  { value: "focus", label: "Focus", title: "Focus Mode: today and what's next", icon: Target },
  { value: "matrix", label: "Matrix", title: "Priority Matrix", icon: Grid2x2 },
  { value: "roadmap", label: "Roadmap", title: "Roadmap by month", icon: Map },
];

const MORE: Tab[] = [
  { value: "list", label: "List", title: "List", icon: List },
  { value: "timeline", label: "Timeline", title: "Timeline", icon: CalendarRange },
  { value: "calendar", label: "Calendar", title: "Calendar", icon: CalendarDays },
];

interface ProjectViewSwitcherProps {
  value: ProjectView;
  onChange: (view: ProjectView) => void;
}

/** Top view bar. The active pill slides between tabs (transform only). */
export function ProjectViewSwitcher({ value, onChange }: ProjectViewSwitcherProps) {
  return (
    <LayoutGroup id="project-views">
      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <div
          role="tablist"
          aria-label="Project view"
          className="inline-flex items-center gap-0.5 rounded-xl border border-border bg-muted/50 p-1"
        >
          {[MAIN, MORE].map((group, gi) => (
            <Fragment key={gi}>
              {gi === 1 && <span aria-hidden className="mx-1 h-4 w-px bg-border" />}
              {group.map(({ value: v, label, title, icon: Icon }) => {
                const active = value === v;
                return (
                  <button
                    key={v}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    title={title}
                    onClick={() => onChange(v)}
                    className={cn(
                      "relative inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                      active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                      gi === 1 && !active && "opacity-80"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="view-pill"
                        className="absolute inset-0 rounded-lg border border-border bg-card shadow-sm"
                        transition={{ type: "spring", stiffness: 520, damping: 40 }}
                      />
                    )}
                    <Icon className="relative size-4" aria-hidden />
                    <span className="relative">{label}</span>
                  </button>
                );
              })}
            </Fragment>
          ))}
        </div>
      </div>
    </LayoutGroup>
  );
}