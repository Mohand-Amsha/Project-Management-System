import { describe, expect, it } from "vitest";
import { roadmapMonths } from "./roadmap";
import { toDay } from "./calendar";
import type { Task, TaskStatus } from "@/types/task";

const TODAY = toDay("2026-12-27T00:00:00.000Z");
const t = (key: string, due: string | null, status: TaskStatus = "todo", labels: string[] = []) =>
  ({ _id: key, key, title: key, status, labels, dueDate: due ? `${due}T00:00:00.000Z` : null }) as unknown as Task;

describe("roadmapMonths", () => {
  const { months, undated } = roadmapMonths(
    [
      t("a", "2026-12-28", "done"),
      t("b", "2026-12-30", "todo", ["milestone"]),
      t("c", "2027-02-10"),
      t("old-open", "2026-10-05"),
      t("old-done", "2026-09-01", "done"),
      t("nodate", null),
      t("nodate-done", null, "done"),
    ],
    TODAY
  );

  it("orders months and hides finished past months", () => {
    expect(months.map((m) => m.key)).toEqual(["2026-10", "2026-12", "2027-02"]);
  });

  it("computes progress, milestones and the current month", () => {
    const dec = months.find((m) => m.key === "2026-12")!;
    expect(dec.label).toBe("December 2026");
    expect(dec.isCurrent).toBe(true);
    expect(dec.percent).toBe(50);
    expect(dec.milestones.map((x) => x.key)).toEqual(["b"]);
  });

  it("returns only unfinished undated tasks", () => {
    expect(undated.map((x) => x.key)).toEqual(["nodate"]);
  });
});
