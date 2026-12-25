import { describe, expect, it } from "vitest";
import { dayToIso, getSpan, layoutWeek, monthGrid, shiftTaskDates, toDay, weekdayOf } from "./calendar";
import type { Task } from "@/types/task";

const t = (key: string, startDate?: string, dueDate?: string) => ({ _id: key, key, startDate, dueDate }) as unknown as Task;
const d = (s: string) => toDay(`${s}T00:00:00.000Z`);

describe("calendar helpers", () => {
  it("knows the weekday", () => {
    expect(weekdayOf(d("1970-01-01"))).toBe(4); // Thursday
    expect(weekdayOf(d("2026-12-23"))).toBe(3); // Wednesday
  });

  it("builds December 2026 starting on Sunday Nov 29", () => {
    const weeks = monthGrid(2026, 11, 0);
    expect(weeks).toHaveLength(5);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect(weeks[0][0].day).toBe(d("2026-11-29"));
    expect(weeks[0][0].inMonth).toBe(false);
    expect(weeks[0][2].dayOfMonth).toBe(1);
    expect(weeks[0][2].inMonth).toBe(true);
    expect(weeks[4][6].day).toBe(d("2027-01-02"));
  });

  it("respects Monday as the first day", () => {
    expect(monthGrid(2026, 11, 1)[0][0].day).toBe(d("2026-11-30"));
  });

  it("getSpan handles one or two dates and none", () => {
    expect(getSpan(t("a"))).toBeNull();
    expect(getSpan(t("a", undefined, "2026-12-05T00:00:00.000Z"))).toEqual({ start: d("2026-12-05"), end: d("2026-12-05") });
    expect(getSpan(t("a", "2026-12-03T00:00:00.000Z", "2026-12-05T00:00:00.000Z"))).toEqual({ start: d("2026-12-03"), end: d("2026-12-05") });
  });

  it("puts overlapping tasks on different lanes and reuses free lanes", () => {
    const week = monthGrid(2026, 11, 0)[1]; // Dec 6-12
    const a = t("A", "2026-12-06T00:00:00.000Z", "2026-12-08T00:00:00.000Z");
    const b = t("B", "2026-12-07T00:00:00.000Z", "2026-12-07T00:00:00.000Z");
    const c = t("C", "2026-12-09T00:00:00.000Z", "2026-12-09T00:00:00.000Z");
    const lanes = layoutWeek(week, [c, b, a]);
    expect(lanes).toHaveLength(2);
    expect(lanes[0].slice(0, 4).map((x) => x?.key ?? null)).toEqual(["A", "A", "A", "C"]);
    expect(lanes[1][1]?.key).toBe("B");
  });

  it("clips tasks to the week and ignores tasks outside it", () => {
    const week = monthGrid(2026, 11, 0)[1];
    const long = t("L", "2026-11-30T00:00:00.000Z", "2026-12-20T00:00:00.000Z");
    const out = t("O", "2026-12-20T00:00:00.000Z", "2026-12-21T00:00:00.000Z");
    const lanes = layoutWeek(week, [long, out]);
    expect(lanes).toHaveLength(1);
    expect(lanes[0].every((x) => x?.key === "L")).toBe(true);
  });

  it("shifts only the dates a task has", () => {
    expect(shiftTaskDates(t("a", "2026-12-03T00:00:00.000Z", "2026-12-05T00:00:00.000Z"), 2)).toEqual({
      startDate: dayToIso(d("2026-12-05")),
      dueDate: dayToIso(d("2026-12-07")),
    });
    expect(shiftTaskDates(t("a", undefined, "2026-12-05T00:00:00.000Z"), -1)).toEqual({ dueDate: dayToIso(d("2026-12-04")) });
  });
});