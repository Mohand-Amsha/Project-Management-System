"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { StatusCell } from "@/components/tasks/TaskListView";
import { useMyTasks } from "@/hooks/useMyTasks";
import { PRIORITY_STYLES } from "@/lib/constants";
import { formatDate, isOverdue } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { MyTask } from "@/types/task";

type Tab = "open" | "done";

const DAY_MS = 24 * 60 * 60 * 1000;
const byDue = (a: MyTask, b: MyTask) =>
  new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime();

function TaskRow({ task }: { task: MyTask }) {
  const overdue = isOverdue(task.dueDate, task.status);
  return (
    <li className="flex items-center gap-4 px-4 py-3 hover:bg-muted/40">
      <div className="min-w-0 flex-1 space-y-1">
        <Link
          href={`/projects/${task.project._id}/tasks/${task._id}`}
          className={cn(
            "block truncate text-sm font-medium hover:underline",
            task.status === "done" && "text-muted-foreground line-through"
          )}
        >
          {task.title}
        </Link>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-mono">{task.key}</span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: task.project.color }} />
            {task.project.name}
          </span>
        </div>
      </div>

      <Badge variant="secondary" className={cn("hidden px-1.5 text-[10px] sm:inline-flex", PRIORITY_STYLES[task.priority])}>
        {task.priority.toUpperCase()}
      </Badge>

      <div
        className={cn(
          "hidden w-32 shrink-0 items-center justify-end gap-1 whitespace-nowrap text-xs text-muted-foreground md:flex",
          overdue && "font-medium text-red-600"
        )}
      >
        {task.dueDate ? (
          <>
            <Clock className="h-3 w-3" />
            {formatDate(task.dueDate)}
          </>
        ) : (
          "No due date"
        )}
      </div>

      <StatusCell task={task} />
    </li>
  );
}

function Section({ title, tasks, alert }: { title: string; tasks: MyTask[]; alert?: boolean }) {
  if (tasks.length === 0) return null;
  return (
    <section className="space-y-2">
      <h2 className={cn("text-sm font-semibold", alert && "text-red-600")}>
        {title} <span className="font-normal text-muted-foreground">· {tasks.length}</span>
      </h2>
      <ul className="divide-y rounded-lg border bg-card">
        {tasks.map((task) => (
          <TaskRow key={task._id} task={task} />
        ))}
      </ul>
    </section>
  );
}

export default function MyTasksPage() {
  const { data, isLoading, isError } = useMyTasks();
  const [tab, setTab] = useState<Tab>("open");
  // Taken once per visit so the groups do not shift while you look at them
  const [now] = useState(() => Date.now());

  const groups = useMemo(() => {
    const tasks = data ?? [];
    const open = tasks.filter((t) => t.status !== "done");
    const done = tasks
      .filter((t) => t.status === "done")
      .sort((a, b) => (b.completedAt ?? b.updatedAt).localeCompare(a.completedAt ?? a.updatedAt));

    const weekAhead = now + 7 * DAY_MS;
    const dated = open.filter((t) => t.dueDate).sort(byDue);

    return {
      open,
      done,
      overdue: dated.filter((t) => isOverdue(t.dueDate, t.status)),
      thisWeek: dated.filter(
        (t) => !isOverdue(t.dueDate, t.status) && new Date(t.dueDate!).getTime() <= weekAhead
      ),
      later: dated.filter((t) => new Date(t.dueDate!).getTime() > weekAhead),
      undated: open.filter((t) => !t.dueDate),
    };
  }, [data, now]);

  if (isLoading) return <LoadingSpinner />;
  if (isError) return <div className="text-red-500">Failed to load your tasks.</div>;

  const tabs: { value: Tab; label: string; count: number }[] = [
    { value: "open", label: "Open", count: groups.open.length },
    { value: "done", label: "Completed", count: groups.done.length },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">My Tasks</h1>
        <p className="text-muted-foreground">Everything assigned to you, across all your projects.</p>
      </div>

      <div className="inline-flex rounded-lg border bg-muted/40 p-1" role="tablist" aria-label="Task filter">
        {tabs.map(({ value, label, count }) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
              tab === value && "bg-background text-foreground shadow-sm"
            )}
          >
            {label} <span className="text-xs opacity-70">{count}</span>
          </button>
        ))}
      </div>

      {tab === "open" ? (
        groups.open.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="You're all caught up"
            description="Tasks assigned to you will show up here, most urgent first."
          />
        ) : (
          <div className="space-y-6">
            <Section title="Overdue" tasks={groups.overdue} alert />
            <Section title="Due this week" tasks={groups.thisWeek} />
            <Section title="Later" tasks={groups.later} />
            <Section title="No due date" tasks={groups.undated} />
          </div>
        )
      ) : groups.done.length === 0 ? (
        <EmptyState icon={CheckCircle2} title="Nothing completed yet" description="Finished tasks will be listed here." />
      ) : (
        <Section title="Completed" tasks={groups.done} />
      )}
    </div>
  );
}