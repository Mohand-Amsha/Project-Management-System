import { toDay, todayDay } from "@/lib/calendar";
import type { TaskPriority, TaskStatus } from "@/types/task";

/**
 * How many whole days a task is late. 0 means it is not late: no due date, done,
 * or due today (a task due today is still on time). Uses the same calendar-day
 * maths as Focus mode, so both views always agree.
 */
export function daysLate(
  dueDate: string | null | undefined,
  status: TaskStatus,
  today: number = todayDay()
): number {
  if (!dueDate || status === "done") return 0;
  return Math.max(0, today - toDay(dueDate));
}

/** "Dec 30" (read in UTC to match toDay) */
export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

/** 12 -> "12", 120 -> "99+" so a counter never gets wide */
export function compactCount(n: number): string {
  return n > 99 ? "99+" : String(n);
}

/** Priorities worth a word on the card. Low and medium only get a quiet dot. */
export const LOUD_PRIORITIES: TaskPriority[] = ["high", "urgent"];