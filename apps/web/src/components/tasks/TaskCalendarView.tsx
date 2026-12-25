"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/EmptyState";
import { TASK_COLUMNS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { WEEK_STARTS_ON, dayToDate, getSpan, layoutWeek, monthGrid, shiftTaskDates, todayDay } from "@/lib/calendar";
import { useRescheduleTask } from "@/hooks/useRescheduleTask";
import type { Task, TaskStatus } from "@/types/task";

const BAR_COLORS: Record<TaskStatus, string> = {
  todo: "bg-slate-400 dark:bg-slate-500",
  in_progress: "bg-blue-500",
  review: "bg-amber-500",
  done: "bg-green-500",
};

const MAX_LANES = 3;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface Props {
  projectId: string;
  tasks: Task[];
}

export function TaskCalendarView({ projectId, tasks }: Props) {
  const reschedule = useRescheduleTask(projectId);
  const [today] = useState(() => todayDay());
  const [cursor, setCursor] = useState(() => {
    const d = dayToDate(todayDay());
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
  });
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [dragging, setDragging] = useState<{ taskId: string; fromDay: number } | null>(null);
  const [overDay, setOverDay] = useState<number | null>(null);

  const weeks = useMemo(() => monthGrid(cursor.year, cursor.month), [cursor]);
  const layouts = useMemo(() => weeks.map((w) => layoutWeek(w, tasks)), [weeks, tasks]);
  const undated = tasks.filter((t) => !getSpan(t)).length;

  const weekdayLabels = [...WEEKDAYS.slice(WEEK_STARTS_ON), ...WEEKDAYS.slice(0, WEEK_STARTS_ON)];
  const title = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(cursor.year, cursor.month, 1))
  );

  const go = (delta: number) => {
    setExpanded(new Set());
    setCursor((c) => {
      const d = new Date(Date.UTC(c.year, c.month + delta, 1));
      return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
    });
  };

  const goToday = () => {
    setExpanded(new Set());
    const d = dayToDate(todayDay());
    setCursor({ year: d.getUTCFullYear(), month: d.getUTCMonth() });
  };

  const toggleWeek = (firstDay: number) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(firstDay)) next.delete(firstDay);
      else next.add(firstDay);
      return next;
    });

  const handleDrop = (day: number) => {
    const drag = dragging;
    setDragging(null);
    setOverDay(null);
    if (!drag || day === drag.fromDay) return;
    const task = tasks.find((t) => t._id === drag.taskId);
    if (!task) return;
    reschedule.mutate({ taskId: task._id, payload: shiftTaskDates(task, day - drag.fromDay) });
  };

  if (tasks.length === 0) {
    return <EmptyState title="No tasks yet" description="Create a task and give it dates to see it on the calendar." />;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => go(-1)} aria-label="Previous month">
            <ChevronLeft className="size-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={() => go(1)} aria-label="Next month">
            <ChevronRight className="size-4" />
          </Button>
          <Button variant="outline" onClick={goToday}>
            Today
          </Button>
          <h2 className="ml-2 text-lg font-semibold">{title}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          {TASK_COLUMNS.map((c) => (
            <span key={c.status} className="flex items-center gap-1.5">
              <span className={cn("size-2.5 rounded-sm", BAR_COLORS[c.status])} />
              {c.label}
            </span>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <div className="min-w-[720px]">
          <div className="grid grid-cols-7 border-b bg-muted/40 text-xs font-medium text-muted-foreground">
            {weekdayLabels.map((w) => (
              <div key={w} className="px-2 py-1.5">
                {w}
              </div>
            ))}
          </div>

          {weeks.map((week, wi) => {
            const lanes = layouts[wi];
            const firstDay = week[0].day;
            const isOpen = expanded.has(firstDay);
            const shown = isOpen ? lanes : lanes.slice(0, MAX_LANES);
            const hidden = lanes.length - shown.length;

            return (
              <div key={firstDay} className="grid grid-cols-7 border-b last:border-b-0">
                {week.map((cell, ci) => (
                  <div
                    key={cell.day}
                    onDragOver={(e) => {
                      if (!dragging) return;
                      e.preventDefault();
                      setOverDay(cell.day);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleDrop(cell.day);
                    }}
                    className={cn(
                      "min-h-24 border-r p-1 last:border-r-0",
                      !cell.inMonth && "bg-muted/30 text-muted-foreground",
                      overDay === cell.day && "bg-primary/10"
                    )}
                  >
                    <div className="mb-1 flex justify-end">
                      <span
                        className={cn(
                          "flex size-6 items-center justify-center rounded-full text-xs",
                          cell.day === today && "bg-primary font-semibold text-primary-foreground"
                        )}
                      >
                        {cell.dayOfMonth}
                      </span>
                    </div>

                    {shown.map((lane, li) => {
                      const task = lane[ci];
                      if (!task) return <div key={li} className="mb-0.5 h-5" />;
                      const span = getSpan(task)!;
                      const starts = span.start === cell.day;
                      const ends = span.end === cell.day;
                      const showLabel = starts || ci === 0;
                      return (
                        <Link
                          key={li}
                          href={`/projects/${projectId}/tasks/${task._id}`}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.effectAllowed = "move";
                            e.dataTransfer.setData("text/plain", task._id);
                            setDragging({ taskId: task._id, fromDay: cell.day });
                          }}
                          onDragEnd={() => {
                            setDragging(null);
                            setOverDay(null);
                          }}
                          title={`${task.key} · ${task.title}`}
                          className={cn(
                            "mb-0.5 flex h-5 items-center truncate px-1.5 text-[11px] font-medium text-white",
                            BAR_COLORS[task.status],
                            starts ? "rounded-l" : "-ml-[5px]",
                            ends ? "rounded-r" : "-mr-[5px]",
                            dragging?.taskId === task._id && "opacity-50"
                          )}
                        >
                          {showLabel ? (
                            <span className="truncate">
                              {task.key} {task.title}
                            </span>
                          ) : (
                            <span className="sr-only">{task.title}</span>
                          )}
                        </Link>
                      );
                    })}

                    {ci === 0 && (hidden > 0 || isOpen) && lanes.length > MAX_LANES && (
                      <button
                        type="button"
                        onClick={() => toggleWeek(firstDay)}
                        className="mt-0.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                      >
                        {isOpen ? "Show less" : `+${hidden} more`}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Drag a task onto another day to reschedule it. Dragging works with a mouse; on touch screens open the task to change its dates.
        {undated > 0 && ` ${undated} task${undated === 1 ? " has" : "s have"} no dates and ${undated === 1 ? "is" : "are"} not shown.`}
      </p>
    </div>
  );
}