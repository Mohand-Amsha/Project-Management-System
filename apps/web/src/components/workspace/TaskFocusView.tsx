"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CalendarCheck, Check, ChevronDown, Timer } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { EmptyState } from "@/components/shared/EmptyState";
import { PersonBubble } from "@/components/shared/PersonBubble";
import { useUpdateTask } from "@/hooks/useTask";
import { dueLabel, focusBuckets, type FocusGroupId } from "@/lib/focus";
import { PRIORITY_STYLES } from "@/lib/constants";
import { pomodoro, usePomodoro } from "@/lib/pomodoro";
import { cn } from "@/lib/utils";
import type { Task } from "@/types/task";
import { PomodoroTimer } from "./PomodoroTimer";

const GROUP_TONE: Record<FocusGroupId, string> = {
  overdue: "text-rose-700 dark:text-rose-300",
  today: "text-foreground",
  soon: "text-muted-foreground",
};

/** One white card. The round button on the left marks the task done. */
function FocusCard({ task, projectId, dim }: { task: Task; projectId: string; dim?: boolean }) {
  const update = useUpdateTask(task._id);
  const timer = usePomodoro();
  const focusing = timer.task?.id === task._id;
  const label = dueLabel(task.dueDate);
  const late = label.startsWith("Overdue");

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.2 }}
      className={cn(
        "flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 transition-colors",
        focusing && "border-foreground/40",
        dim && "opacity-75"
      )}
    >
      <button
        type="button"
        aria-label={`Mark ${task.key} as done`}
        disabled={update.isPending}
        onClick={() => update.mutate({ status: "done" })}
        className="group/check grid size-6 shrink-0 place-items-center rounded-full border border-muted-foreground/40 text-transparent transition-[transform,color,border-color] hover:border-emerald-500 hover:text-emerald-500 active:scale-90 focus-visible:outline-2 focus-visible:outline-ring"
      >
        <Check className="size-3.5" aria-hidden />
      </button>

      <div className="min-w-0 flex-1">
        <Link
          href={`/projects/${projectId}/tasks/${task._id}`}
          className="block truncate text-sm font-medium hover:underline"
        >
          {task.title}
        </Link>
        <p className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-mono">{task.key}</span>
          <span className={cn("rounded-full px-1.5 py-px font-medium capitalize", PRIORITY_STYLES[task.priority])}>
            {task.priority}
          </span>
          <span className={cn(late && "font-medium text-rose-700 dark:text-rose-300")}>{label}</span>
        </p>
      </div>

      <button
        type="button"
        onClick={() => {
          if (focusing) return pomodoro.toggle();
          pomodoro.setTask({ id: task._id, key: task.key, title: task.title });
          if (timer.mode !== "focus") pomodoro.setMode("focus");
          pomodoro.start();
        }}
        aria-label={focusing ? "Toggle timer" : `Start a focus session on ${task.key}`}
        title={focusing ? (timer.running ? "Pause" : "Resume") : "Start focus session"}
        className={cn(
          "grid size-8 shrink-0 place-items-center rounded-full border transition-[transform,background-color] active:scale-90 focus-visible:outline-2 focus-visible:outline-ring",
          focusing && timer.running
            ? "border-foreground bg-foreground text-background"
            : "border-border text-muted-foreground hover:text-foreground"
        )}
      >
        <Timer className="size-4" aria-hidden />
      </button>

      {task.assignee ? (
        <PersonBubble name={task.assignee.name} avatar={task.assignee.avatar} />
      ) : (
        <span title="Unassigned" className="size-7 shrink-0 rounded-full border border-dashed border-muted-foreground/40" />
      )}
    </motion.li>
  );
}

interface TaskFocusViewProps {
  projectId: string;
  tasks: Task[];
}

/** Only what needs attention now: overdue, today and the next few days. */
export function TaskFocusView({ projectId, tasks }: TaskFocusViewProps) {
  const { groups, hidden } = useMemo(() => focusBuckets(tasks), [tasks]);
  const [showHidden, setShowHidden] = useState(false);
  const shown = groups.reduce((n, g) => n + g.tasks.length, 0);

  return (
    <div className="grid gap-5 rounded-3xl bg-muted/40 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-6">
        <header>
          <h2 className="text-lg font-semibold tracking-tight">Focus mode</h2>
          <p className="text-sm text-muted-foreground">
            {shown === 0
              ? "Nothing is due in the next few days."
              : `${shown} task${shown === 1 ? "" : "s"} need${shown === 1 ? "s" : ""} you now. Everything else is out of the way.`}
          </p>
        </header>

        {shown === 0 && (
          <EmptyState
            icon={CalendarCheck}
            title="You're clear for now"
            description={hidden.length ? `${hidden.length} later task${hidden.length === 1 ? " is" : "s are"} hidden.` : "No open tasks."}
          />
        )}

        <AnimatePresence initial={false}>
          {groups.map((g) => (
            <section key={g.id} aria-label={g.label}>
              <h3 className={cn("mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide", GROUP_TONE[g.id])}>
                {g.label}
                <span className="rounded-full bg-card px-1.5 py-px font-medium tabular-nums text-muted-foreground">{g.tasks.length}</span>
              </h3>
              <ul className="space-y-2">
                <AnimatePresence initial={false}>
                  {g.tasks.map((t) => (
                    <FocusCard key={t._id} task={t} projectId={projectId} />
                  ))}
                </AnimatePresence>
              </ul>
            </section>
          ))}
        </AnimatePresence>

        {hidden.length > 0 && (
          <section>
            <button
              type="button"
              aria-expanded={showHidden}
              onClick={() => setShowHidden((v) => !v)}
              className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <ChevronDown className={cn("size-4 transition-transform", showHidden && "rotate-180")} aria-hidden />
              {showHidden ? "Hide" : "Show"} {hidden.length} later task{hidden.length === 1 ? "" : "s"}
            </button>
            {showHidden && (
              <ul className="mt-2 space-y-2">
                {hidden.map((t) => (
                  <FocusCard key={t._id} task={t} projectId={projectId} dim />
                ))}
              </ul>
            )}
          </section>
        )}
      </div>

      <aside className="order-first lg:order-none lg:sticky lg:top-4 lg:self-start">
        <PomodoroTimer />
      </aside>
    </div>
  );
}