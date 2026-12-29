import { describe, expect, it } from "vitest";
import { compactCount, daysLate, shortDate } from "./board";
import { toDay } from "./calendar";

const today = toDay("2026-12-28T00:00:00.000Z");

describe("daysLate", () => {
  it("is 0 with no due date, when done, or due today or later", () => {
    expect(daysLate(null, "todo", today)).toBe(0);
    expect(daysLate(undefined, "todo", today)).toBe(0);
    expect(daysLate("2026-12-20T00:00:00.000Z", "done", today)).toBe(0);
    expect(daysLate("2026-12-28T00:00:00.000Z", "todo", today)).toBe(0);
    expect(daysLate("2026-12-29T00:00:00.000Z", "in_progress", today)).toBe(0);
  });

  it("counts whole days once the due day has passed", () => {
    expect(daysLate("2026-12-27T00:00:00.000Z", "todo", today)).toBe(1);
    expect(daysLate("2026-12-20T23:59:00.000Z", "review", today)).toBe(8);
  });
});

describe("shortDate and compactCount", () => {
  it("formats the stored day", () => {
    expect(shortDate("2026-12-30T00:00:00.000Z")).toBe("Dec 30");
  });
  it("caps big counters", () => {
    expect(compactCount(0)).toBe("0");
    expect(compactCount(99)).toBe("99");
    expect(compactCount(100)).toBe("99+");
  });
});