"use client";

import Link from "next/link";
import { useMemo } from "react";

import { PersonBubble } from "@/components/shared/PersonBubble";
import { dueLabel, matrixBuckets, type Quadrant } from "@/lib/focus";
import { cn } from "@/lib/utils";
import type { Task } from "@/types/task";

const QUADRANTS: { id: Quadrant; title: string; hint: string; accent: string }[] = [
  { id: "do", title: "Do first", hint: "Important and due soon", accent: "bg-rose-400" },
  { id: "plan", title: "Schedule", hint: "Important, not urgent yet", accent: "bg-sky-400" },
  { id: "quick", title: "Quick wins", hint: "Due soon, lower priority", accent: "bg-amber-400" },
  { id: "later", title: "Later", hint: "Neither, for now", accent: "bg-zinc-300 dark:bg-zinc-600" },
];

function Row({ task, projectId }: { task: Task; projectId: string }) {
  const label = dueLabel(task.dueDate);
  return (
    <li>
      <Link
        href={`/projects/${projectId}/tasks/${task._id}`}
        className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-2 transition-colors hover:border-foreground/30 focus-visible:outline-2 focus-visible:outline-ring"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{task.title}</p>
          <p className="text-xs text-muted-foreground">
            <span className="font-mono">{task.key}</span> · <span className={cn(label.startsWith("Overdue") && "text-rose-700 dark:text-rose-300")}>{label}</span>
          </p>
        </div>
        {task.assignee && <PersonBubble name={task.assignee.name} avatar={task.assignee.avatar} className="size-6" />}
      </Link>
    </li>
  );
}

/** Eisenhower grid: importance = High/Urgent priority, urgency = due within 3 days or overdue. */
export function TaskMatrixView({ projectId, tasks }: { projectId: string; tasks: Task[] }) {
  const buckets = useMemo(() => matrixBuckets(tasks), [tasks]);

  return (
    <div className="rounded-3xl bg-muted/40 p-4 sm:p-6">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Priority matrix</h2>
          <p className="text-sm text-muted-foreground">Open tasks sorted by importance and urgency.</p>
        </div>
        <p className="hidden text-xs text-muted-foreground sm:block">Important = High or Urgent · Urgent = due in 3 days or less</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {QUADRANTS.map((q) => (
          <section key={q.id} aria-label={q.title} className="flex min-h-48 flex-col rounded-2xl border border-border bg-background/60 p-3">
            <header className="mb-2 flex items-center gap-2 px-1">
              <span className={cn("size-2 rounded-full", q.accent)} aria-hidden />
              <h3 className="text-sm font-semibold">{q.title}</h3>
              <span className="text-xs text-muted-foreground">{q.hint}</span>
              <span className="ml-auto rounded-full bg-card px-2 py-px text-xs font-medium tabular-nums">{buckets[q.id].length}</span>
            </header>
            {buckets[q.id].length === 0 ? (
              <p className="m-auto text-sm text-muted-foreground">Nothing here</p>
            ) : (
              <ul className="max-h-80 space-y-1.5 overflow-y-auto pr-0.5">
                {buckets[q.id].map((t) => (
                  <Row key={t._id} task={t} projectId={projectId} />
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}