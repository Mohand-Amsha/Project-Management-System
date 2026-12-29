import type { Task } from "@/types/task";
import { todayDay, dayToDate } from "./calendar";
import { isMilestone } from "./pulse";

export interface RoadmapMonth {
  /** "2026-12" */
  key: string;
  label: string;
  isCurrent: boolean;
  tasks: Task[];
  milestones: Task[];
  done: number;
  percent: number;
}

const monthKey = (iso: string) => {
  const d = new Date(iso);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

/**
 * Groups dated tasks by due month. A past month is only listed while it still
 * has unfinished work. Tasks without a due date are returned separately.
 */
export function roadmapMonths(
  tasks: Task[],
  today: number = todayDay()
): { months: RoadmapMonth[]; undated: Task[] } {
  const currentKey = monthKey(dayToDate(today).toISOString());
  const map = new Map<string, Task[]>();
  const undated: Task[] = [];

  for (const t of tasks) {
    if (!t.dueDate) {
      if (t.status !== "done") undated.push(t);
      continue;
    }
    const k = monthKey(t.dueDate);
    map.set(k, [...(map.get(k) ?? []), t]);
  }

  const months = [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .filter(([k, list]) => k >= currentKey || list.some((t) => t.status !== "done"))
    .map(([key, list]): RoadmapMonth => {
      const sorted = [...list].sort((a, b) => a.dueDate!.localeCompare(b.dueDate!));
      const done = sorted.filter((t) => t.status === "done").length;
      return {
        key,
        label: monthLabel(key),
        isCurrent: key === currentKey,
        tasks: sorted,
        milestones: sorted.filter(isMilestone),
        done,
        percent: Math.round((done / sorted.length) * 100),
      };
    });

  return { months, undated };
}