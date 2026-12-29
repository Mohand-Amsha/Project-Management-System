"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Flag } from "lucide-react";
import { useMemo, useState } from "react";

import { computePulse, PULSE_STATUSES, type HealthLevel } from "@/lib/pulse";
import { cn } from "@/lib/utils";
import type { Task, TaskStatus } from "@/types/task";

const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  review: "Review",
  done: "Done",
};

/** Soft, muted fills. Same order as the board: To Do, In Progress, Review, Done. */
const SEGMENT: Record<TaskStatus, string> = {
  todo: "bg-zinc-300 dark:bg-zinc-600",
  in_progress: "bg-sky-300/90 dark:bg-sky-400/55",
  review: "bg-amber-300/90 dark:bg-amber-400/55",
  done: "bg-emerald-300/90 dark:bg-emerald-400/55",
};

const PILL: Record<HealthLevel, { box: string; dot: string; attention: boolean }> = {
  on_track: {
    box: "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-200",
    dot: "bg-emerald-500",
    attention: false,
  },
  complete: {
    box: "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-200",
    dot: "bg-emerald-500",
    attention: false,
  },
  needs_focus: {
    box: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-200",
    dot: "bg-amber-500",
    attention: true,
  },
  behind: {
    box: "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-200",
    dot: "bg-rose-500",
    attention: true,
  },
  empty: {
    box: "border-border bg-muted text-muted-foreground",
    dot: "bg-muted-foreground/50",
    attention: false,
  },
};

/** Small dark tooltip. Shown by the parent's `group/tip` hover or keyboard focus. */
function Tip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      role="tooltip"
      className={cn(
        "pointer-events-none absolute z-20 whitespace-nowrap rounded-lg bg-foreground px-2.5 py-1.5 text-xs font-medium text-background opacity-0 shadow-sm transition-opacity duration-150",
        "group-hover/tip:opacity-100 group-focus-visible/tip:opacity-100",
        className
      )}
    >
      {children}
    </span>
  );
}

interface ProjectPulseBarProps {
  tasks: Task[];
  /** Show a quiet placeholder of the same height while tasks load */
  loading?: boolean;
}

/** One thin row that answers "how is this project doing?" */
export function ProjectPulseBar({ tasks, loading }: ProjectPulseBarProps) {
  const reduce = useReducedMotion();
  const [hovered, setHovered] = useState<TaskStatus | null>(null);
  const pulse = useMemo(() => computePulse(tasks), [tasks]);

  const shell =
    "rounded-2xl border border-border bg-card px-4 py-3 shadow-[0_1px_0_rgba(0,0,0,0.02)]";

  if (loading) {
    return <div aria-hidden className={cn(shell, "h-[3.25rem] animate-pulse bg-muted/50")} />;
  }

  const { health, milestone, counts, total, percent } = pulse;
  const pill = PILL[health.level];
  const visible = PULSE_STATUSES.filter((s) => counts[s] > 0);
  const summary = PULSE_STATUSES.map((s) => `${STATUS_LABEL[s]} ${counts[s]}`).join(", ");

  return (
    <section aria-label="Project pulse" className={shell}>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 md:flex-nowrap">
        {/* 1. Health */}
        <button
          type="button"
          aria-describedby="pulse-health-reason"
          className={cn(
            "group/tip relative order-1 inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring",
            pill.box
          )}
        >
          <span className="relative grid size-2 place-items-center">
            {pill.attention && (
              <span className={cn("absolute inline-flex size-full rounded-full opacity-60 motion-safe:animate-ping", pill.dot)} />
            )}
            <span className={cn("relative size-2 rounded-full", pill.dot)} />
          </span>
          {health.label}
          <Tip className="left-0 top-full mt-2">
            <span id="pulse-health-reason">{health.reason}</span>
          </Tip>
        </button>

        {/* 2. Segmented progress (on narrow screens it drops to its own full-width row) */}
        <div
          role="group"
          aria-label={`Tasks by status: ${summary}`}
          className="order-3 h-2 w-full min-w-40 md:order-2 md:w-auto md:flex-1"
        >
          {total === 0 ? (
            <div className="h-full w-full rounded-full bg-muted" />
          ) : (
            <div className="flex h-full gap-0.5" onMouseLeave={() => setHovered(null)}>
              {visible.map((s, i) => (
                <motion.div
                  key={s}
                  tabIndex={0}
                  aria-label={`${STATUS_LABEL[s]}: ${counts[s]} of ${total}`}
                  onMouseEnter={() => setHovered(s)}
                  onFocus={() => setHovered(s)}
                  onBlur={() => setHovered(null)}
                  initial={reduce ? false : { scaleX: 0, opacity: 0 }}
                  animate={{ scaleX: 1, opacity: hovered && hovered !== s ? 0.4 : 1 }}
                  transition={{ duration: 0.28, delay: reduce ? 0 : i * 0.06, ease: "easeOut" }}
                  style={{ flexGrow: counts[s], transformOrigin: "left" }}
                  className={cn(
                    "group/tip relative h-full min-w-1.5 basis-0 rounded-full outline-none transition-[flex-grow] duration-300 first:rounded-l-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                    SEGMENT[s]
                  )}
                >
                  <Tip className="bottom-full left-1/2 mb-2 -translate-x-1/2">
                    {STATUS_LABEL[s]} · {counts[s]}
                  </Tip>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* 3. Next milestone */}
        <p className="order-4 flex w-full min-w-0 items-center gap-1.5 text-sm md:order-3 md:w-auto md:max-w-[18rem]">
          <Flag aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
          {milestone ? (
            <span className="truncate" title={`${milestone.key} · ${milestone.title}`}>
              <span className="font-medium text-foreground">{milestone.title}</span>{" "}
              <span className="text-muted-foreground">{milestone.when}</span>
            </span>
          ) : (
            <span className="text-muted-foreground">{total > 0 && percent === 100 ? "All tasks done" : "No upcoming deadline"}</span>
          )}
        </p>

        {/* 4. Completion */}
        <p
          className="order-2 ml-auto shrink-0 text-sm md:order-4 md:ml-0"
          title={`${counts.done} of ${total} tasks done`}
        >
          <span className="font-semibold tabular-nums text-foreground">{percent}%</span>{" "}
          <span className="text-muted-foreground">Completed</span>
        </p>
      </div>
    </section>
  );
}