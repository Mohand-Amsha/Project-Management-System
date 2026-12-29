import type { Task, TaskPriority } from "@/types/task";
import { toDay, todayDay } from "./calendar";

/** How many days ahead still count as "imminent" in Focus Mode. */
export const FOCUS_WINDOW_DAYS = 3;

export const PRIORITY_RANK: Record<TaskPriority, number> = { urgent: 3, high: 2, medium: 1, low: 0 };

export type FocusGroupId = "overdue" | "today" | "soon";

export interface FocusGroup {
  id: FocusGroupId;
  label: string;
  tasks: Task[];
}

const isOpen = (t: Task) => t.status !== "done";

/** Higher priority first, then earlier due date, then key. */
function byUrgency(a: Task, b: Task): number {
  return (
    PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] ||
    (a.dueDate ? toDay(a.dueDate) : Infinity) - (b.dueDate ? toDay(b.dueDate) : Infinity) ||
    a.key.localeCompare(b.key)
  );
}

/**
 * Splits open tasks into what Focus Mode shows (overdue, today, the next few
 * days) and what it hides (later or undated).
 */
export function focusBuckets(
  tasks: Task[],
  today: number = todayDay()
): { groups: FocusGroup[]; hidden: Task[] } {
  const overdue: Task[] = [];
  const dueToday: Task[] = [];
  const soon: Task[] = [];
  const hidden: Task[] = [];

  for (const t of tasks.filter(isOpen)) {
    if (!t.dueDate) {
      hidden.push(t);
      continue;
    }
    const diff = toDay(t.dueDate) - today;
    if (diff < 0) overdue.push(t);
    else if (diff === 0) dueToday.push(t);
    else if (diff <= FOCUS_WINDOW_DAYS) soon.push(t);
    else hidden.push(t);
  }

  overdue.sort((a, b) => toDay(a.dueDate!) - toDay(b.dueDate!) || byUrgency(a, b));
  dueToday.sort(byUrgency);
  soon.sort((a, b) => toDay(a.dueDate!) - toDay(b.dueDate!) || byUrgency(a, b));
  hidden.sort((a, b) => (a.dueDate ? toDay(a.dueDate) : Infinity) - (b.dueDate ? toDay(b.dueDate) : Infinity) || byUrgency(a, b));

  const groups: FocusGroup[] = [
    { id: "overdue" as const, label: "Overdue", tasks: overdue },
    { id: "today" as const, label: "Today", tasks: dueToday },
    { id: "soon" as const, label: "Coming up", tasks: soon },
  ].filter((g) => g.tasks.length > 0);

  return { groups, hidden };
}

/** "Overdue 2d", "Today", "Tomorrow", "In 3 days", or "No date". */
export function dueLabel(dueDate: string | null | undefined, today: number = todayDay()): string {
  if (!dueDate) return "No date";
  const diff = toDay(dueDate) - today;
  if (diff < 0) return `Overdue ${-diff}d`;
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return `In ${diff} days`;
}

/* ---------- Priority matrix (Eisenhower) ---------- */

export type Quadrant = "do" | "plan" | "quick" | "later";

export const isImportant = (t: Pick<Task, "priority">) => t.priority === "high" || t.priority === "urgent";

/** Urgent = overdue or due within the focus window. */
export const isUrgent = (t: Pick<Task, "dueDate">, today: number = todayDay()) =>
  !!t.dueDate && toDay(t.dueDate) - today <= FOCUS_WINDOW_DAYS;

export function quadrantOf(t: Task, today: number = todayDay()): Quadrant {
  const important = isImportant(t);
  const urgent = isUrgent(t, today);
  if (important && urgent) return "do";
  if (important) return "plan";
  if (urgent) return "quick";
  return "later";
}

/** Open tasks grouped into the four quadrants, most pressing first in each. */
export function matrixBuckets(tasks: Task[], today: number = todayDay()): Record<Quadrant, Task[]> {
  const out: Record<Quadrant, Task[]> = { do: [], plan: [], quick: [], later: [] };
  for (const t of tasks.filter(isOpen)) out[quadrantOf(t, today)].push(t);
  (Object.keys(out) as Quadrant[]).forEach((q) => out[q].sort(byUrgency));
  return out;
}