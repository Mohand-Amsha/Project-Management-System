"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarRange } from "lucide-react";

import { EmptyState } from "@/components/shared/EmptyState";
import { useUpdateTask } from "@/hooks/useTask";
import { TASK_COLUMNS } from "@/lib/constants";
import { getInitials } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Task, TaskStatus } from "@/types/task";

/* ---------- date helpers ----------
 * Dates are stored as UTC midnight. We work with whole "day numbers"
 * (days since 1970-01-01) so there is no time-zone or daylight-saving maths.
 */
const DAY_MS = 86_400_000;
const toDay = (iso: string) => Math.floor(new Date(iso).getTime() / DAY_MS);
const dayToIso = (day: number) => new Date(day * DAY_MS).toISOString();
const dayToDate = (day: number) => new Date(day * DAY_MS);
const todayDay = () => {
  const n = new Date();
  return Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / DAY_MS);
};

const ZOOMS = {
  week: { label: "Week", dayWidth: 36 },
  month: { label: "Month", dayWidth: 12 },
} as const;
type Zoom = keyof typeof ZOOMS;

const ROW_HEIGHT = 44;
const LEFT_WIDTH = 240;

const BAR_COLORS: Record<TaskStatus, string> = {
  todo: "bg-slate-400 dark:bg-slate-500",
  in_progress: "bg-blue-500",
  review: "bg-amber-500",
  done: "bg-green-500",
};

/** A task's bar runs from start to due; with only one date it is a single day. */
function getSpan(task: Task): { start: number; end: number } | null {
  const start = task.startDate ? toDay(task.startDate) : null;
  const due = task.dueDate ? toDay(task.dueDate) : null;
  if (start === null && due === null) return null;
  const s = start ?? due!;
  const e = due ?? start!;
  return { start: Math.min(s, e), end: Math.max(s, e) };
}
/** Vertical centre of a bar inside its row (bar is 20px tall, 10px from the top) */
const BAR_CENTER = 20;

const ARROW_GREY = "var(--muted-foreground)";
const ARROW_RED = "#ef4444";

/**
 * Draws one elbow arrow per dependency, from the end of the task that must
 * finish first to the start of the task that waits for it. Red means the plan
 * is broken: the waiting task is scheduled to start before the other one ends.
 */
function DependencyArrows({
  tasks,
  rangeStart,
  totalDays,
  dayWidth,
}: {
  tasks: Task[];
  rangeStart: number;
  totalDays: number;
  dayWidth: number;
}) {
  const rowOf = new Map(tasks.map((t, i) => [t._id, i]));
  const GAP = 8;
  const paths: { key: string; d: string; broken: boolean }[] = [];

  tasks.forEach((successor, successorRow) => {
    const s = getSpan(successor);
    if (!s) return;
    for (const predecessorId of successor.dependsOn ?? []) {
      const predecessorRow = rowOf.get(predecessorId);
      if (predecessorRow === undefined) continue;
      const p = getSpan(tasks[predecessorRow]);
      if (!p) continue;

      const x1 = (p.end + 1 - rangeStart) * dayWidth;
      const y1 = predecessorRow * ROW_HEIGHT + BAR_CENTER;
      const x2 = (s.start - rangeStart) * dayWidth;
      const y2 = successorRow * ROW_HEIGHT + BAR_CENTER;

      let d: string;
      if (x2 >= x1 + GAP * 2) {
        d = `M ${x1} ${y1} H ${x1 + GAP} V ${y2} H ${x2}`;
      } else {
        // not enough room: go around through the gap between the two rows
        const yMid = y1 + (y2 > y1 ? 1 : -1) * (ROW_HEIGHT / 2);
        d = `M ${x1} ${y1} H ${x1 + GAP} V ${yMid} H ${x2 - GAP} V ${y2} H ${x2}`;
      }
      paths.push({ key: `${predecessorId}-${successor._id}`, d, broken: s.start <= p.end });
    }
  });

  if (paths.length === 0) return null;

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute top-0 z-[5]"
      style={{ left: LEFT_WIDTH, width: totalDays * dayWidth, height: tasks.length * ROW_HEIGHT }}
    >
      <defs>
        {[
          { id: "tl-arrow", color: ARROW_GREY },
          { id: "tl-arrow-broken", color: ARROW_RED },
        ].map(({ id, color }) => (
          <marker
            key={id}
            id={id}
            viewBox="0 0 7 7"
            refX="7"
            refY="3.5"
            markerWidth="7"
            markerHeight="7"
            markerUnits="userSpaceOnUse"
            orient="auto"
          >
            <path d="M0,0 L7,3.5 L0,7 z" fill={color} />
          </marker>
        ))}
      </defs>
      {paths.map(({ key, d, broken }) => (
        <path
          key={key}
          d={d}
          fill="none"
          stroke={broken ? ARROW_RED : ARROW_GREY}
          strokeWidth="1.5"
          strokeLinejoin="round"
          markerEnd={`url(#${broken ? "tl-arrow-broken" : "tl-arrow"})`}
        />
      ))}
    </svg>
  );
}

type DragMode = "move" | "left" | "right";

interface RowProps {
  task: Task;
  projectId: string;
  rangeStart: number;
  totalDays: number;
  dayWidth: number;
  today: number;
}

function TimelineRow({ task, projectId, rangeStart, totalDays, dayWidth, today }: RowProps) {
  const router = useRouter();
  const update = useUpdateTask(task._id);
  const span = getSpan(task);

  // Everything about the drag in progress lives in state (no refs needed)
  const [drag, setDrag] = useState<{
    mode: DragMode;
    startX: number;
    days: number;
    moved: boolean;
  } | null>(null);

  let start = span?.start ?? 0;
  let end = span?.end ?? 0;
  if (drag) {
    if (drag.mode === "move") {
      start += drag.days;
      end += drag.days;
    } else if (drag.mode === "left") {
      start = Math.min(start + drag.days, end);
    } else {
      end = Math.max(end + drag.days, start);
    }
  }

  const onPointerDown = (mode: DragMode) => (e: React.PointerEvent<HTMLElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ mode, startX: e.clientX, days: 0, moved: false });
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    setDrag({
      ...drag,
      days: Math.round(dx / dayWidth),
      moved: drag.moved || Math.abs(dx) > 3,
    });
  };

  const onPointerUp = () => {
    if (!drag || !span) return;

    if (!drag.moved) {
      // a plain click opens the task
      setDrag(null);
      router.push(`/projects/${projectId}/tasks/${task._id}`);
      return;
    }
    if (drag.days !== 0) {
      update.mutate(
        { startDate: dayToIso(start), dueDate: dayToIso(end) },
        { onSettled: () => setDrag(null) }
      );
    } else {
      setDrag(null);
    }
  };

  const left = (start - rangeStart) * dayWidth;
  const width = (end - start + 1) * dayWidth;

  return (
    <div className="flex border-b" style={{ height: ROW_HEIGHT }}>
      <div
        className="sticky left-0 z-10 flex shrink-0 items-center gap-2 border-r bg-card px-3"
        style={{ width: LEFT_WIDTH }}
      >
        <span className="font-mono text-[11px] text-muted-foreground">{task.key}</span>
        <span className="truncate text-sm font-medium">{task.title}</span>
      </div>

      <div
        className="relative shrink-0"
        style={{
          width: totalDays * dayWidth,
          backgroundImage:
            "repeating-linear-gradient(to right, var(--border) 0, var(--border) 1px, transparent 1px, transparent " +
            dayWidth * 7 +
            "px)",
        }}
      >
        {today >= rangeStart && today <= rangeStart + totalDays && (
          <div
            className="absolute inset-y-0 w-px bg-red-500/70"
            style={{ left: (today - rangeStart + 0.5) * dayWidth }}
          />
        )}

        {span ? (
          <>
            <div
              role="button"
              tabIndex={0}
              aria-label={`${task.key} ${task.title}. Click to open, drag to reschedule.`}
              onKeyDown={(e) => {
                if (e.key === "Enter") router.push(`/projects/${projectId}/tasks/${task._id}`);
              }}
              onPointerDown={onPointerDown("move")}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={() => setDrag(null)}
              className={cn(
                "group absolute top-2.5 h-5 cursor-grab touch-none select-none rounded-[4px] outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing",
                BAR_COLORS[task.status],
                update.isPending && "opacity-60"
              )}
              style={{ left, width }}
            >
              <span
                onPointerDown={onPointerDown("left")}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                className="absolute inset-y-0 left-0 w-1.5 cursor-ew-resize rounded-l-[4px] hover:bg-black/20"
              />
              <span
                onPointerDown={onPointerDown("right")}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                className="absolute inset-y-0 right-0 w-1.5 cursor-ew-resize rounded-r-[4px] hover:bg-black/20"
              />
            </div>
            <div
              className="pointer-events-none absolute top-2.5 flex h-5 items-center gap-1.5 whitespace-nowrap text-xs"
              style={{ left: left + width + 8 }}
            >
              <span className="font-medium">{task.title}</span>
              {task.assignee && (
                <span className="text-muted-foreground">{getInitials(task.assignee.name)}</span>
              )}
            </div>
          </>
        ) : (
          <span
            className="sticky block w-max px-3 pt-3 text-xs text-muted-foreground"
            style={{ left: LEFT_WIDTH }}
          >
            No dates — set a start and due date to show this task
          </span>
        )}
      </div>
    </div>
  );
}

export function TaskTimelineView({ projectId, tasks }: { projectId: string; tasks: Task[] }) {
  const [zoom, setZoom] = useState<Zoom>("week");
  const scrollRef = useRef<HTMLDivElement>(null);
  const dayWidth = ZOOMS[zoom].dayWidth;
  const today = todayDay();

  const sorted = useMemo(() => {
    return [...tasks].sort((a, b) => {
      const sa = getSpan(a)?.start ?? Number.MAX_SAFE_INTEGER;
      const sb = getSpan(b)?.start ?? Number.MAX_SAFE_INTEGER;
      return sa - sb || a.createdAt.localeCompare(b.createdAt);
    });
  }, [tasks]);

  const { rangeStart, totalDays } = useMemo(() => {
    let min = today - 7;
    let max = today + 28;
    for (const t of tasks) {
      const s = getSpan(t);
      if (!s) continue;
      min = Math.min(min, s.start - 3);
      max = Math.max(max, s.end + 14);
    }
    // begin on a Monday so the weekly lines line up with the calendar
    const monday = min - ((((dayToDate(min).getUTCDay() + 6) % 7) + 7) % 7);
    return { rangeStart: monday, totalDays: max - monday + 1 };
  }, [tasks, today]);

  // Bring "today" into view whenever the zoom changes
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = Math.max(0, (today - rangeStart) * dayWidth - 160);
  }, [dayWidth, rangeStart, today]);

  const days = Array.from({ length: totalDays }, (_, i) => rangeStart + i);
  const months: { label: string; start: number; days: number }[] = [];
  for (const d of days) {
    const date = dayToDate(d);
    const label = date.toLocaleDateString(undefined, { month: "long", year: "numeric", timeZone: "UTC" });
    const last = months[months.length - 1];
    if (last && last.label === label) last.days += 1;
    else months.push({ label, start: d, days: 1 });
  }

  if (tasks.length === 0) {
    return (
      <EmptyState
        icon={CalendarRange}
        title="No tasks yet"
        description="Create a task and give it a start and due date to see it on the timeline."
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        {TASK_COLUMNS.map(({ status, label }) => (
          <span key={status} className="flex items-center gap-1.5">
            <span className={cn("h-2.5 w-2.5 rounded-sm", BAR_COLORS[status])} />
            {label}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-px bg-red-500" /> Today
        </span>
        <span className="flex items-center gap-1.5">
        <span className="text-muted-foreground">→</span> Depends on
        </span>
        <span className="flex items-center gap-1.5">
        <span className="text-red-500">→</span> Starts too early
        </span>
        <span className="hidden sm:inline">Drag a bar to move it, drag its edges to resize.</span>

        <div className="ml-auto inline-flex rounded-lg border bg-muted/40 p-0.5" role="group" aria-label="Zoom">
          {(Object.keys(ZOOMS) as Zoom[]).map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => setZoom(z)}
              aria-pressed={zoom === z}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium",
                zoom === z ? "bg-background text-foreground shadow-sm" : "hover:text-foreground"
              )}
            >
              {ZOOMS[z].label}
            </button>
          ))}
        </div>
      </div>

      <div ref={scrollRef} className="overflow-x-auto rounded-lg border bg-card">
        <div style={{ width: LEFT_WIDTH + totalDays * dayWidth }}>
          {/* header: months, then days */}
          <div className="sticky top-0 z-20 border-b bg-muted/40 text-xs text-muted-foreground">
            <div className="flex">
              <div
                className="sticky left-0 z-10 shrink-0 border-r bg-muted px-3 py-2 font-medium"
                style={{ width: LEFT_WIDTH }}
              >
                Task
              </div>
              <div className="flex">
                {months.map((m) => (
                  <div
                    key={m.start}
                    className="overflow-hidden whitespace-nowrap border-r px-2 py-1 font-medium"
                    style={{ width: m.days * dayWidth }}
                  >
                  <span className= "sticky inline-block px-2" style={{ left: LEFT_WIDTH }}>
                    {m.label}
                  </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex">
              <div className="sticky left-0 z-10 shrink-0 border-r bg-muted" style={{ width: LEFT_WIDTH }} />
              <div className="flex">
                {days.map((d) => {
                  const date = dayToDate(d);
                  const dow = date.getUTCDay();
                  const showAll = zoom === "week";
                  const isMonday = dow === 1;
                  return (
                    <div
                      key={d}
                      className={cn(
                        "overflow-visible whitespace-nowrap py-1 text-center text-[10px]",
                        (dow === 5 || dow === 6) && "opacity-60",
                        d === today && "font-bold text-red-500"
                      )}
                      style={{ width: dayWidth }}
                    >
                      {showAll || isMonday || d === today ? date.getUTCDate() : ""}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="relative">
            <DependencyArrows
              tasks={sorted}
              rangeStart={rangeStart}
              totalDays={totalDays}
              dayWidth={dayWidth}
            />
            {sorted.map((task) => (
              <TimelineRow
                key={task._id}
                task={task}
                projectId={projectId}
                rangeStart={rangeStart}
                totalDays={totalDays}
                dayWidth={dayWidth}
                today={today}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}