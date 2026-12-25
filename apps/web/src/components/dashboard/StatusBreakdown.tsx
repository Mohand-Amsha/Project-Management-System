import { ListChecks } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/EmptyState";
import { TASK_COLUMNS } from "@/lib/constants";
import type { TaskStatus } from "@/types/task";

const CHART_HEIGHT = 160;
const SERIES = ["var(--viz-ord-1)", "var(--viz-ord-2)", "var(--viz-ord-3)", "var(--viz-ord-4)"];

/** Rounds the max up to a tidy number so the gridlines land on round values */
function niceMax(max: number): { top: number; step: number } {
  const step = Math.max(1, Math.ceil(max / 4));
  return { top: Math.ceil(max / step) * step, step };
}

export function StatusBreakdown({ counts }: { counts: Record<TaskStatus, number> }) {
  const total = TASK_COLUMNS.reduce((sum, { status }) => sum + counts[status], 0);

  if (total === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tasks by status</CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={ListChecks}
            title="No tasks yet"
            description="Create tasks in a project and they will be counted here."
          />
        </CardContent>
      </Card>
    );
  }

  const max = Math.max(...TASK_COLUMNS.map(({ status }) => counts[status]));
  const { top, step } = niceMax(max);
  const ticks: number[] = [];
  for (let v = 0; v <= top; v += step) ticks.push(v);
  const donePercent = Math.round((counts.done / total) * 100);

  return (
    <Card className="viz-root">
      <CardHeader>
        <CardTitle className="text-base">Tasks by status</CardTitle>
        <div className="flex items-baseline gap-2 pt-1">
          <span className="text-3xl font-bold">{donePercent}%</span>
          <span className="text-sm text-muted-foreground">
            done · {counts.done} of {total} {total === 1 ? "task" : "tasks"}
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex gap-2">
          {/* y axis labels */}
          <div className="relative w-6 shrink-0" style={{ height: CHART_HEIGHT }}>
            {ticks.map((t) => (
              <span
                key={t}
                className="absolute right-0 -translate-y-1/2 text-[11px] tabular-nums"
                style={{ bottom: (t / top) * CHART_HEIGHT, color: "var(--viz-ink-2)" }}
              >
                {t}
              </span>
            ))}
          </div>

          <div className="min-w-0 flex-1">
            <div className="relative" style={{ height: CHART_HEIGHT }}>
              {/* gridlines */}
              {ticks.map((t) => (
                <div
                  key={t}
                  className="absolute inset-x-0"
                  style={{
                    bottom: (t / top) * CHART_HEIGHT,
                    borderTop: `1px solid ${t === 0 ? "var(--viz-baseline)" : "var(--viz-grid)"}`,
                  }}
                />
              ))}

              {/* columns */}
              <div className="absolute inset-0 flex items-end justify-around">
                {TASK_COLUMNS.map(({ status, label }, i) => {
                  const count = counts[status];
                  const h = (count / top) * CHART_HEIGHT;
                  return (
                    <div
                      key={status}
                      className="group relative flex h-full w-1/4 items-end justify-center outline-none"
                      tabIndex={0}
                      role="img"
                      aria-label={`${label}: ${count} ${count === 1 ? "task" : "tasks"}`}
                    >
                      <div
                        className="relative w-6 rounded-t-[4px] transition-opacity group-hover:opacity-80 group-focus-visible:ring-2 group-focus-visible:ring-ring"
                        style={{ height: Math.max(h, count > 0 ? 2 : 0), backgroundColor: SERIES[i] }}
                      >
                        <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-xs font-medium tabular-nums">
                          {count}
                        </span>
                      </div>

                      {/* tooltip on hover / keyboard focus */}
                      <div className="pointer-events-none absolute bottom-full z-10 mb-6 hidden whitespace-nowrap rounded-md border bg-popover px-2.5 py-1.5 text-xs shadow-md group-hover:block group-focus-visible:block">
                        <p className="flex items-center gap-1.5 text-popover-foreground">
                          <span className="h-0.5 w-3" style={{ backgroundColor: SERIES[i] }} />
                          <span style={{ color: "var(--viz-ink-2)" }}>{label}</span>
                        </p>
                        <p className="font-semibold">
                          {count} {count === 1 ? "task" : "tasks"} · {Math.round((count / total) * 100)}%
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* x axis labels */}
            <div className="mt-2 flex justify-around">
              {TASK_COLUMNS.map(({ status, label }) => (
                <span
                  key={status}
                  className="w-1/4 text-center text-[11px]"
                  style={{ color: "var(--viz-ink-2)" }}
                >
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* table version for screen readers */}
        <table className="sr-only">
          <caption>Tasks by status</caption>
          <thead>
            <tr><th>Status</th><th>Tasks</th></tr>
          </thead>
          <tbody>
            {TASK_COLUMNS.map(({ status, label }) => (
              <tr key={status}><td>{label}</td><td>{counts[status]}</td></tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}