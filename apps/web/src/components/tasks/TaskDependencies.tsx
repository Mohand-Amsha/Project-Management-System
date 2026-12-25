"use client";

import { AlertTriangle, X } from "lucide-react";

import { Label } from "@/components/ui/label";
import { useTasks } from "@/hooks/useTasks";

const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30";

/**
 * Picks the tasks that must be finished before this one can start.
 * It only edits the list in the parent's form; saving happens with the rest of the task.
 */
export function TaskDependencies({
  projectId,
  taskId,
  value,
  onChange,
}: {
  projectId: string;
  taskId: string;
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  const { data: tasks = [] } = useTasks(projectId);

  const selected = value
    .map((id) => tasks.find((t) => t._id === id))
    .filter((t): t is NonNullable<typeof t> => !!t);
  const options = tasks
    .filter((t) => t._id !== taskId && !value.includes(t._id))
    .sort((a, b) => a.key.localeCompare(b.key, undefined, { numeric: true }));
  const unfinished = selected.filter((t) => t.status !== "done").length;

  return (
    <div className="space-y-1.5">
      <Label htmlFor="task-dependency">Depends on</Label>

      {selected.length > 0 && (
        <ul className="space-y-1">
          {selected.map((t) => (
            <li
              key={t._id}
              className="flex items-center gap-2 rounded-md border bg-muted/40 px-2 py-1 text-xs"
            >
              <span className="font-mono text-muted-foreground">{t.key}</span>
              <span className="min-w-0 flex-1 truncate">{t.title}</span>
              <button
                type="button"
                onClick={() => onChange(value.filter((id) => id !== t._id))}
                aria-label={`Remove dependency on ${t.key}`}
                className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <select
        id="task-dependency"
        className={selectClass}
        value=""
        onChange={(e) => e.target.value && onChange([...value, e.target.value])}
        disabled={options.length === 0}
      >
        <option value="">{options.length === 0 ? "No other tasks to add" : "Add a task..."}</option>
        {options.map((t) => (
          <option key={t._id} value={t._id}>
            {t.key} · {t.title}
          </option>
        ))}
      </select>

      {unfinished > 0 ? (
        <p className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
          <AlertTriangle className="h-3 w-3" />
          Waiting on {unfinished} unfinished {unfinished === 1 ? "task" : "tasks"}
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">This task can start only after these are done.</p>
      )}
    </div>
  );
}