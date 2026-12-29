import type { Task, TaskStatus } from "@/types/task";
import { toDay, todayDay } from "./calendar";

export const PULSE_STATUSES: TaskStatus[] = ["todo", "in_progress", "review", "done"];

export type HealthLevel = "empty" | "on_track" | "needs_focus" | "behind" | "complete";

export interface PulseHealth {
  level: HealthLevel;
  /** Text shown in the pill */
  label: string;
  /** One-line explanation shown on hover/focus */
  reason: string;
}

export interface PulseMilestone {
  key: string;
  title: string;
  /** Whole days from today (0 = today) */
  days: number;
  /** "in 6 days", "tomorrow" or "today" */
  when: string;
  /** "Beta Launch in 6 days" */
  text: string;
}

export interface Pulse {
  total: number;
  counts: Record<TaskStatus, number>;
  percent: number;
  health: PulseHealth;
  milestone: PulseMilestone | null;
}

/** A task counts as a milestone when it carries the "milestone" label. */
export const isMilestone = (task: Pick<Task, "labels">): boolean =>
  (task.labels ?? []).some((l) => l.trim().toLowerCase() === "milestone");

function whenText(days: number): string {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}

/**
 * Summarises a project from its tasks.
 *
 * Health:
 *  - behind:      an unfinished task is past its due date -> "2d Behind" (the most overdue one)
 *  - needs focus: nothing is late, but a task due within 3 days has not been started
 *  - on track:    everything else
 *
 * Next milestone: the soonest unfinished task labelled "milestone" with a due
 * date today or later. If there is none, the soonest unfinished task with a due date.
 */
export function computePulse(tasks: Task[], today: number = todayDay()): Pulse {
  const counts: Record<TaskStatus, number> = { todo: 0, in_progress: 0, review: 0, done: 0 };
  for (const t of tasks) counts[t.status] += 1;

  const total = tasks.length;
  const percent = total === 0 ? 0 : Math.round((counts.done / total) * 100);
  const open = tasks.filter((t) => t.status !== "done");

  // ---- health ----
  let health: PulseHealth;
  if (total === 0) {
    health = { level: "empty", label: "No tasks yet", reason: "Add a task to start tracking this project." };
  } else if (open.length === 0) {
    health = { level: "complete", label: "Complete", reason: "Every task is done." };
  } else {
    let worstLate = 0;
    let worstKey = "";
    let startSoon: Task | undefined;
    for (const t of open) {
      if (!t.dueDate) continue;
      const diff = toDay(t.dueDate) - today;
      if (diff < 0 && -diff > worstLate) {
        worstLate = -diff;
        worstKey = t.key;
      }
      if (diff >= 0 && diff <= 3 && t.status === "todo" && !startSoon) startSoon = t;
    }
    if (worstLate > 0) {
      health = {
        level: "behind",
        label: `${worstLate}d Behind`,
        reason: `${worstKey} is ${worstLate} day${worstLate === 1 ? "" : "s"} past its due date.`,
      };
    } else if (startSoon) {
      health = {
        level: "needs_focus",
        label: "Needs Focus",
        reason: `${startSoon.key} is due soon and has not been started.`,
      };
    } else {
      health = { level: "on_track", label: "On Track", reason: "Nothing is overdue." };
    }
  }

  // ---- next milestone ----
  const upcoming = open
    .filter((t) => t.dueDate && toDay(t.dueDate) >= today)
    .sort((a, b) => toDay(a.dueDate!) - toDay(b.dueDate!));
  const pick = upcoming.find(isMilestone) ?? upcoming[0];
  const milestone: PulseMilestone | null = pick
    ? (() => {
        const days = toDay(pick.dueDate!) - today;
        const when = whenText(days);
        return { key: pick.key, title: pick.title, days, when, text: `${pick.title} ${when}` };
      })()
    : null;

  return { total, counts, percent, health, milestone };
}