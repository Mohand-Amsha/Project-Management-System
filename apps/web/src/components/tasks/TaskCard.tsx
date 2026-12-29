"use client";

import { MessageSquare, Paperclip, User } from "lucide-react";

import { PersonBubble } from "@/components/shared/PersonBubble";
import { compactCount, daysLate, LOUD_PRIORITIES, shortDate } from "@/lib/board";
import { cn } from "@/lib/utils";
import type { Task, TaskPriority } from "@/types/task";

const PRIORITY_DOT: Record<TaskPriority, string> = {
  low: "bg-slate-300 dark:bg-slate-600",
  medium: "bg-amber-400",
  high: "bg-orange-500",
  urgent: "bg-red-600",
};

const MAX_LABELS = 3;

interface TaskCardProps {
  task: Task;
  className?: string;
  /** Highlights the assignee's avatar when the board is already narrowed to them */
  activeAssigneeId?: string | null;
  /** When set, the assignee avatar becomes a button that narrows the board to that person */
  onFilterAssignee?: (id: string) => void;
}

/** One card on the board. Quiet by default; small signals appear only when they matter. */
export function TaskCard({ task, className, activeAssigneeId, onFilterAssignee }: TaskCardProps) {
  const late = daysLate(task.dueDate, task.status);
  const comments = task.commentCount ?? 0;
  const files = task.attachmentCount ?? 0;
  const labels = task.labels ?? [];
  const loud = LOUD_PRIORITIES.includes(task.priority);
  const assignee = task.assignee;
  const filtering = !!assignee && activeAssigneeId === assignee._id;

  return (
    <article
      className={cn(
        "relative cursor-grab overflow-hidden rounded-xl border border-border bg-card px-3.5 py-3 text-card-foreground transition-colors hover:border-foreground/25",
        className
      )}
    >
      {late > 0 && (
        <span
          aria-hidden
          data-testid="overdue-bar"
          className="absolute bottom-3 left-0 top-3 w-[3px] rounded-r-full bg-red-500"
        />
      )}

      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] text-muted-foreground">{task.key}</span>
        <span
          className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground"
          title={`Priority: ${task.priority}`}
        >
          {loud && <span className="font-medium capitalize text-foreground">{task.priority}</span>}
          <span aria-hidden className={cn("size-1.5 rounded-full", PRIORITY_DOT[task.priority])} />
          <span className="sr-only">{loud ? "" : `Priority ${task.priority}`}</span>
        </span>
      </div>

      <h4 className="mt-1 text-[13px] font-medium leading-snug tracking-tight">{task.title}</h4>

      {task.description && (
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{task.description}</p>
      )}

      {labels.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {labels.slice(0, MAX_LABELS).map((label) => (
            <span key={label} className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
              {label}
            </span>
          ))}
          {labels.length > MAX_LABELS && (
            <span className="px-1 py-0.5 text-[11px] text-muted-foreground">+{labels.length - MAX_LABELS}</span>
          )}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3 text-[11px] tabular-nums text-muted-foreground">
          {comments > 0 && (
            <span className="inline-flex items-center gap-1" title={`${comments} comment${comments === 1 ? "" : "s"}`}>
              <MessageSquare className="size-3" aria-hidden />
              {compactCount(comments)}
              <span className="sr-only">{comments === 1 ? "comment" : "comments"}</span>
            </span>
          )}
          {files > 0 && (
            <span className="inline-flex items-center gap-1" title={`${files} file${files === 1 ? "" : "s"}`}>
              <Paperclip className="size-3" aria-hidden />
              {compactCount(files)}
              <span className="sr-only">{files === 1 ? "file" : "files"}</span>
            </span>
          )}
          {task.dueDate && (
            <span
              className={cn("truncate", late > 0 && "font-medium text-red-600 dark:text-red-400")}
              title={`Due ${shortDate(task.dueDate)}`}
            >
              {late > 0 ? (
                <>
                  <span className="sr-only">Overdue, due {shortDate(task.dueDate)}. </span>
                  <span aria-hidden>{late}d late</span>
                </>
              ) : (
                shortDate(task.dueDate)
              )}
            </span>
          )}
        </div>

        {assignee ? (
          onFilterAssignee ? (
            <button
              type="button"
              aria-pressed={filtering}
              aria-label={filtering ? `Show everyone's tasks` : `Show only ${assignee.name}'s tasks`}
              title={filtering ? "Show everyone" : `Show only ${assignee.name}'s tasks`}
              // The card behind this button opens on click and starts a drag on press; this should do neither
              onPointerDown={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onFilterAssignee(assignee._id);
              }}
              className={cn(
                "rounded-full p-0.5 transition-transform hover:scale-110 active:scale-90 focus-visible:outline-2 focus-visible:outline-ring",
                filtering && "ring-2 ring-foreground"
              )}
            >
              <PersonBubble name={assignee.name} avatar={assignee.avatar} className="size-5 text-[9px]" />
            </button>
          ) : (
            <PersonBubble name={assignee.name} avatar={assignee.avatar} className="size-5 text-[9px]" />
          )
        ) : (
          <span
            title="Unassigned"
            className="grid size-5 shrink-0 place-items-center rounded-full border border-dashed border-border text-muted-foreground"
          >
            <User className="size-3" aria-hidden />
            <span className="sr-only">Unassigned</span>
          </span>
        )}
      </div>
    </article>
  );
}