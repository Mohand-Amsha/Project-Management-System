import { describe, expect, it } from "vitest";
import { computePulse } from "./pulse";
import { toDay } from "./calendar";
import type { Task, TaskStatus } from "@/types/task";

const TODAY = toDay("2026-12-27T00:00:00.000Z");
const at = (offset: number) => new Date((TODAY + offset) * 86_400_000).toISOString();
const t = (key: string, status: TaskStatus, due?: number, labels: string[] = []) =>
  ({ _id: key, key, title: key, status, dueDate: due === undefined ? null : at(due), labels }) as unknown as Task;

describe("computePulse", () => {
  it("handles an empty project", () => {
    const p = computePulse([], TODAY);
    expect(p.health.level).toBe("empty");
    expect(p.percent).toBe(0);
    expect(p.milestone).toBeNull();
  });

  it("counts statuses and rounds the percentage", () => {
    const p = computePulse([t("a", "done"), t("b", "done"), t("c", "todo"), t("d", "review")], TODAY);
    expect(p.counts).toEqual({ todo: 1, in_progress: 0, review: 1, done: 2 });
    expect(p.percent).toBe(50);
    const q = computePulse([t("a", "done"), t("b", "todo"), t("c", "todo")], TODAY);
    expect(q.percent).toBe(33);
  });

  it("is complete when everything is done", () => {
    expect(computePulse([t("a", "done", -5)], TODAY).health.level).toBe("complete");
  });

  it("is behind by the most overdue open task, ignoring done ones", () => {
    const p = computePulse([t("a", "in_progress", -1), t("b", "todo", -2), t("c", "done", -30)], TODAY);
    expect(p.health.level).toBe("behind");
    expect(p.health.label).toBe("2d Behind");
    expect(p.health.reason).toContain("b");
  });

  it("needs focus when a not-started task is due within 3 days", () => {
    expect(computePulse([t("a", "todo", 3)], TODAY).health.label).toBe("Needs Focus");
    expect(computePulse([t("a", "todo", 4)], TODAY).health.label).toBe("On Track");
    expect(computePulse([t("a", "in_progress", 1)], TODAY).health.label).toBe("On Track");
  });

  it("is on track when nothing is late", () => {
    expect(computePulse([t("a", "review", 10), t("b", "todo")], TODAY).health.level).toBe("on_track");
  });

  it("prefers a labelled milestone, otherwise the soonest due task", () => {
    const p = computePulse([t("soon", "todo", 2), t("Beta Launch", "todo", 6, ["Milestone"])], TODAY);
    expect(p.milestone?.text).toBe("Beta Launch in 6 days");
    const q = computePulse([t("later", "todo", 9), t("soon", "todo", 1)], TODAY);
    expect(q.milestone?.text).toBe("soon tomorrow");
    expect(computePulse([t("x", "todo", 0)], TODAY).milestone?.text).toBe("x today");
  });

  it("skips finished and past-due tasks for the milestone", () => {
    const p = computePulse([t("old", "todo", -3), t("fin", "done", 2), t("none", "todo")], TODAY);
    expect(p.milestone).toBeNull();
  });
});