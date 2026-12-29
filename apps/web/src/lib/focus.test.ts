import { describe, expect, it } from "vitest";
import { dueLabel, focusBuckets, matrixBuckets, quadrantOf } from "./focus";
import { toDay } from "./calendar";
import type { Task, TaskPriority, TaskStatus } from "@/types/task";

const TODAY = toDay("2026-12-27T00:00:00.000Z");
const at = (o: number) => new Date((TODAY + o) * 86_400_000).toISOString();
const t = (key: string, due: number | null, priority: TaskPriority = "medium", status: TaskStatus = "todo") =>
  ({ _id: key, key, title: key, status, priority, dueDate: due === null ? null : at(due) }) as unknown as Task;

describe("focusBuckets", () => {
  it("shows overdue, today and the next 3 days, and hides the rest", () => {
    const { groups, hidden } = focusBuckets(
      [t("late", -2), t("now", 0), t("tmr", 1), t("d3", 3), t("d4", 4), t("none", null), t("fin", 0, "medium", "done")],
      TODAY
    );
    expect(groups.map((g) => [g.id, g.tasks.map((x) => x.key)])).toEqual([
      ["overdue", ["late"]],
      ["today", ["now"]],
      ["soon", ["tmr", "d3"]],
    ]);
    expect(hidden.map((x) => x.key)).toEqual(["d4", "none"]);
  });

  it("drops empty groups and sorts today by priority", () => {
    const { groups } = focusBuckets([t("a", 0, "low"), t("b", 0, "urgent"), t("c", 0, "high")], TODAY);
    expect(groups).toHaveLength(1);
    expect(groups[0].tasks.map((x) => x.key)).toEqual(["b", "c", "a"]);
  });
});

describe("dueLabel", () => {
  it("is human", () => {
    expect(dueLabel(at(-2), TODAY)).toBe("Overdue 2d");
    expect(dueLabel(at(0), TODAY)).toBe("Today");
    expect(dueLabel(at(1), TODAY)).toBe("Tomorrow");
    expect(dueLabel(at(5), TODAY)).toBe("In 5 days");
    expect(dueLabel(null, TODAY)).toBe("No date");
  });
});

describe("priority matrix", () => {
  it("puts tasks in the right quadrant", () => {
    expect(quadrantOf(t("a", 1, "urgent"), TODAY)).toBe("do");
    expect(quadrantOf(t("b", 20, "high"), TODAY)).toBe("plan");
    expect(quadrantOf(t("c", -1, "low"), TODAY)).toBe("quick");
    expect(quadrantOf(t("d", null, "medium"), TODAY)).toBe("later");
    expect(quadrantOf(t("e", 3, "medium"), TODAY)).toBe("quick");
    expect(quadrantOf(t("f", 4, "medium"), TODAY)).toBe("later");
  });

  it("ignores finished tasks", () => {
    const b = matrixBuckets([t("a", 0, "urgent", "done"), t("b", 0, "urgent")], TODAY);
    expect(b.do.map((x) => x.key)).toEqual(["b"]);
  });
});