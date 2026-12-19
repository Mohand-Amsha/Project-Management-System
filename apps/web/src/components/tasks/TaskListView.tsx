"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown, ListChecks, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/EmptyState";
import { useUpdateTask } from "@/hooks/useTask";
import { PRIORITY_STYLES, STATUS_STYLES, TASK_COLUMNS } from "@/lib/constants";
import { formatDate, getInitials, isOverdue } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Task, TaskPriority, TaskStatus } from "@/types/task";

type SortKey = "key" | "title" | "status" | "priority" | "assignee" | "startDate" | "dueDate";
type SortDir = "asc" | "desc";

const STATUS_ORDER: Record<TaskStatus, number> = { todo: 0, in_progress: 1, review: 2, done: 3 };
const PRIORITY_ORDER: Record<TaskPriority, number> = { low: 0, medium: 1, high: 2, urgent: 3 };

function sortValue(task: Task, key: SortKey): string | number {
  switch (key) {
    case "key":
      return task.createdAt; // oldest first = key order
    case "title":
      return task.title.toLowerCase();
    case "status":
      return STATUS_ORDER[task.status];
    case "priority":
      return PRIORITY_ORDER[task.priority];
    case "assignee":
      return task.assignee?.name.toLowerCase() ?? "\uffff"; // unassigned last
    case "startDate":
      return task.startDate ? new Date(task.startDate).getTime() : Number.MAX_SAFE_INTEGER;
    case "dueDate":
      return task.dueDate ? new Date(task.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
  }
}

/** Status dropdown inside a row: changing it saves straight away */
export function StatusCell({ task }: { task: Pick<Task, "_id" | "key" | "status"> }) {
  const update = useUpdateTask(task._id);
  return (
    <select
      aria-label={`Status of ${task.key}`}
      value={task.status}
      disabled={update.isPending}
      onChange={(e) => update.mutate({ status: e.target.value as TaskStatus })}
      className={cn(
        "cursor-pointer rounded-full border-0 px-2.5 py-1 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
        STATUS_STYLES[task.status]
      )}
    >
      {TASK_COLUMNS.map(({ status, label }) => (
        <option key={status} value={status}>
          {label}
        </option>
      ))}
    </select>
  );
}

function Header({
  label,
  sortKey,
  sort,
  onSort,
  className,
}: {
  label: string;
  sortKey: SortKey;
  sort: { key: SortKey; dir: SortDir };
  onSort: (key: SortKey) => void;
  className?: string;
}) {
  const active = sort.key === sortKey;
  const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th
      className={cn("px-3 py-2 text-left font-medium", className)}
      aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className="inline-flex items-center gap-1 uppercase tracking-wide hover:text-foreground"
      >
        {label}
        <Icon className={cn("h-3 w-3", !active && "opacity-40")} />
      </button>
    </th>
  );
}

export function TaskListView({ projectId, tasks }: { projectId: string; tasks: Task[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "all">("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: "key", dir: "asc" });

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = tasks.filter(
      (t) =>
        (statusFilter === "all" || t.status === statusFilter) &&
        (q === "" || t.title.toLowerCase().includes(q) || t.key.toLowerCase().includes(q))
    );
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const av = sortValue(a, sort.key);
      const bv = sortValue(b, sort.key);
      return av < bv ? -dir : av > bv ? dir : 0;
    });
  }, [tasks, search, statusFilter, sort]);

  const toggleSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));

  if (tasks.length === 0) {
    return (
      <EmptyState
        icon={ListChecks}
        title="No tasks yet"
        description="Create the first task with the New task button."
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-64 max-w-full">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks"
            className="pl-9"
            aria-label="Search tasks"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as TaskStatus | "all")}
          aria-label="Filter by status"
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value="all">All statuses</option>
          {TASK_COLUMNS.map(({ status, label }) => (
            <option key={status} value={status}>
              {label}
            </option>
          ))}
        </select>
        <span className="ml-auto text-sm text-muted-foreground">
          {rows.length} of {tasks.length} {tasks.length === 1 ? "task" : "tasks"}
        </span>
      </div>

      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full min-w-[800px] text-sm">
          <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <Header label="Key" sortKey="key" sort={sort} onSort={toggleSort} className="w-24" />
              <Header label="Task" sortKey="title" sort={sort} onSort={toggleSort} />
              <Header label="Status" sortKey="status" sort={sort} onSort={toggleSort} className="w-36" />
              <Header label="Priority" sortKey="priority" sort={sort} onSort={toggleSort} className="w-28" />
              <Header label="Assignee" sortKey="assignee" sort={sort} onSort={toggleSort} className="w-44" />
              <Header label="Start" sortKey="startDate" sort={sort} onSort={toggleSort} className="w-28" />
              <Header label="Due" sortKey="dueDate" sort={sort} onSort={toggleSort} className="w-28" />
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-10 text-center text-muted-foreground">
                  No tasks match your search.
                </td>
              </tr>
            ) : (
              rows.map((task) => {
                const overdue = isOverdue(task.dueDate, task.status);
                return (
                  <tr key={task._id} className="hover:bg-muted/40">
                    <td className="px-3 py-2 font-mono text-xs text-muted-foreground">{task.key}</td>
                    <td className="px-3 py-2">
                      <Link
                        href={`/projects/${projectId}/tasks/${task._id}`}
                        className={cn(
                          "font-medium hover:underline",
                          task.status === "done" && "text-muted-foreground line-through"
                        )}
                      >
                        {task.title}
                      </Link>
                    </td>
                    <td className="px-3 py-2">
                      <StatusCell task={task} />
                    </td>
                    <td className="px-3 py-2">
                      <Badge variant="secondary" className={cn("px-1.5 text-[10px]", PRIORITY_STYLES[task.priority])}>
                        {task.priority.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="px-3 py-2">
                      {task.assignee ? (
                        <span className="flex items-center gap-2">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-medium text-primary">
                            {getInitials(task.assignee.name)}
                          </span>
                          <span className="truncate">{task.assignee.name}</span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Unassigned</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-muted-foreground">
                      {task.startDate ? formatDate(task.startDate) : "—"}
                    </td>
                    <td
                      className={cn(
                        "whitespace-nowrap px-3 py-2 text-muted-foreground",
                        overdue && "font-medium text-red-600"
                      )}
                    >
                      {task.dueDate ? formatDate(task.dueDate) : "—"}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}