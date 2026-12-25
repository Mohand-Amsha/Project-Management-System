import type { Task } from "@/types/task";

/* ---------- date helpers ----------
 * Dates are stored as UTC midnight. We work with whole "day numbers"
 * (days since 1970-01-01) so there is no time-zone or daylight-saving maths.
 */
export const DAY_MS = 86_400_000;

/** 0 = Sunday, 1 = Monday, 6 = Saturday. Change this to start the calendar week on another day. */
export const WEEK_STARTS_ON: 0 | 1 | 6 = 0;

export const toDay = (iso: string): number => Math.floor(new Date(iso).getTime() / DAY_MS);
export const dayToIso = (day: number): string => new Date(day * DAY_MS).toISOString();
export const dayToDate = (day: number): Date => new Date(day * DAY_MS);

/** Today's date on the user's own calendar, as a day number */
export const todayDay = (): number => {
  const n = new Date();
  return Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / DAY_MS);
};

/** 0 = Sunday ... 6 = Saturday (1 January 1970 was a Thursday) */
export const weekdayOf = (day: number): number => (((day + 4) % 7) + 7) % 7;

/** A task runs from its start date to its due date; with only one date it is a single day. */
export function getSpan(task: Pick<Task, "startDate" | "dueDate">): { start: number; end: number } | null {
  const start = task.startDate ? toDay(task.startDate) : null;
  const due = task.dueDate ? toDay(task.dueDate) : null;
  if (start === null && due === null) return null;
  const s = start ?? due!;
  const e = due ?? start!;
  return { start: Math.min(s, e), end: Math.max(s, e) };
}

/* ---------- month grid ---------- */
export interface CalendarDay {
  /** Day number (days since 1970-01-01) */
  day: number;
  /** Day of the month, 1 to 31 */
  dayOfMonth: number;
  /** false for the grey days of the previous or next month */
  inMonth: boolean;
}

/**
 * The weeks to show for a month (month: 0 = January). Always whole weeks, so it
 * includes a few days of the neighbouring months. Gives 4 to 6 rows of 7 days.
 */
export function monthGrid(year: number, month: number, weekStartsOn: number = WEEK_STARTS_ON): CalendarDay[][] {
  const first = Math.floor(Date.UTC(year, month, 1) / DAY_MS);
  const daysInMonth = Math.floor(Date.UTC(year, month + 1, 1) / DAY_MS) - first;
  const offset = (weekdayOf(first) - weekStartsOn + 7) % 7;
  const start = first - offset;
  const rows = Math.ceil((offset + daysInMonth) / 7);

  const weeks: CalendarDay[][] = [];
  for (let r = 0; r < rows; r++) {
    const week: CalendarDay[] = [];
    for (let c = 0; c < 7; c++) {
      const day = start + r * 7 + c;
      week.push({
        day,
        dayOfMonth: dayToDate(day).getUTCDate(),
        inMonth: day >= first && day < first + daysInMonth,
      });
    }
    weeks.push(week);
  }
  return weeks;
}

/**
 * Decides which line ("lane") each task sits on within one week, so that a task
 * that lasts several days stays on the same line every day and reads as one bar.
 * Returns lanes[lane][dayIndex]: the task on that line on that day, or null.
 */
export function layoutWeek(week: CalendarDay[], tasks: Task[]): (Task | null)[][] {
  const first = week[0].day;
  const last = week[week.length - 1].day;

  const items = tasks
    .map((task) => ({ task, span: getSpan(task) }))
    .filter((x): x is { task: Task; span: { start: number; end: number } } => !!x.span && x.span.end >= first && x.span.start <= last)
    .sort(
      (a, b) =>
        a.span.start - b.span.start ||
        b.span.end - b.span.start - (a.span.end - a.span.start) ||
        a.task.key.localeCompare(b.task.key)
    );

  const laneEnds: number[] = [];
  const lanes: (Task | null)[][] = [];

  for (const { task, span } of items) {
    const s = Math.max(span.start, first);
    const e = Math.min(span.end, last);
    let lane = laneEnds.findIndex((end) => end < s); // first line that is free from day s on
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(e);
      lanes.push(new Array(week.length).fill(null));
    } else {
      laneEnds[lane] = e;
    }
    for (let d = s; d <= e; d++) lanes[lane][d - first] = task;
  }
  return lanes;
}

/** The new dates when a task is moved by `deltaDays`. Only the dates the task has are included. */
export function shiftTaskDates(
  task: Pick<Task, "startDate" | "dueDate">,
  deltaDays: number
): { startDate?: string; dueDate?: string } {
  const result: { startDate?: string; dueDate?: string } = {};
  if (task.startDate) result.startDate = dayToIso(toDay(task.startDate) + deltaDays);
  if (task.dueDate) result.dueDate = dayToIso(toDay(task.dueDate) + deltaDays);
  return result;
}