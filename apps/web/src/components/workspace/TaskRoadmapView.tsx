"use client";

import { ChevronDown, Flag } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { STATUS_STYLES } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { roadmapMonths, type RoadmapMonth } from "@/lib/roadmap";
import { cn } from "@/lib/utils";
import type { Task } from "@/types/task";

const STATUS_NAME = { todo: "To Do", in_progress: "In Progress", review: "Review", done: "Done" } as const;

function TaskLine({ task, projectId }: { task: Task; projectId: string }) {
  return (
    <li className="flex items-center gap-3 py-1.5 text-sm">
      <span className="w-16 shrink-0 font-mono text-xs text-muted-foreground">{task.key}</span>
      <Link
        href={`/projects/${projectId}/tasks/${task._id}`}
        className={cn("min-w-0 flex-1 truncate hover:underline", task.status === "done" && "text-muted-foreground line-through")}
      >
        {task.title}
      </Link>
      <span className={cn("hidden shrink-0 rounded-full px-2 py-px text-xs font-medium sm:inline", STATUS_STYLES[task.status])}>
        {STATUS_NAME[task.status]}
      </span>
      <span className="w-14 shrink-0 text-right text-xs text-muted-foreground">{task.dueDate ? formatDate(task.dueDate) : ""}</span>
    </li>
  );
}

function MonthRow({ month, projectId }: { month: RoadmapMonth; projectId: string }) {
  const [open, setOpen] = useState(month.isCurrent);
  return (
    <section className="rounded-2xl border border-border bg-card">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-4 rounded-2xl px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-ring"
      >
        <div className="w-36 shrink-0">
          <p className="text-sm font-semibold">{month.label}</p>
          {month.isCurrent && <p className="text-xs text-muted-foreground">This month</p>}
        </div>
        <div className="min-w-0 flex-1">
          <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
            <div className="h-full origin-left rounded-full bg-emerald-300/90 transition-transform duration-300 dark:bg-emerald-400/55" style={{ transform: `scaleX(${month.percent / 100})` }} />
          </div>
          {month.milestones.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {month.milestones.map((m) => (
                <li
                  key={m._id}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-xs",
                    m.status === "done" && "text-muted-foreground line-through"
                  )}
                >
                  <Flag className="size-3" aria-hidden />
                  {m.title} · {formatDate(m.dueDate)}
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="shrink-0 text-xs text-muted-foreground tabular-nums">
          <span className="font-medium text-foreground">{month.done}</span> of {month.tasks.length} done
        </p>
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <ul className="divide-y divide-border/60 border-t border-border px-4 py-1">
          {month.tasks.map((t) => (
            <TaskLine key={t._id} task={t} projectId={projectId} />
          ))}
        </ul>
      )}
    </section>
  );
}

/** Month-by-month plan: progress, milestones, and the tasks behind them. */
export function TaskRoadmapView({ projectId, tasks }: { projectId: string; tasks: Task[] }) {
  const { months, undated } = useMemo(() => roadmapMonths(tasks), [tasks]);
  const [showUndated, setShowUndated] = useState(false);

  return (
    <div className="rounded-3xl bg-muted/40 p-4 sm:p-6">
      <div className="mb-4">
        <h2 className="text-lg font-semibold tracking-tight">Roadmap</h2>
        <p className="text-sm text-muted-foreground">
          Tasks grouped by due month. Add the label <span className="rounded bg-card px-1 font-mono text-xs">milestone</span> to a task to pin it here.
        </p>
      </div>
      {months.length === 0 && undated.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">No dated tasks yet. Give a task a due date and it will appear here.</p>
      ) : (
        <div className="space-y-2">
          {months.map((m) => (
            <MonthRow key={m.key} month={m} projectId={projectId} />
          ))}
          {undated.length > 0 && (
            <section className="rounded-2xl border border-dashed border-border px-4 py-3">
              <button
                type="button"
                aria-expanded={showUndated}
                onClick={() => setShowUndated((v) => !v)}
                className="flex w-full items-center justify-between text-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span>
                  <span className="font-medium text-foreground">No due date</span> · {undated.length} open task{undated.length === 1 ? "" : "s"}
                </span>
                <ChevronDown className={cn("size-4 transition-transform", showUndated && "rotate-180")} aria-hidden />
              </button>
              {showUndated && (
                <ul className="mt-1 divide-y divide-border/60">
                  {undated.map((t) => (
                    <TaskLine key={t._id} task={t} projectId={projectId} />
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}