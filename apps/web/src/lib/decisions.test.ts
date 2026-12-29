import { describe, expect, it } from "vitest";
import { decidedAtFromDate, formatDecisionDate, localDateString } from "./decisions";

describe("decision dates", () => {
  it("formats the local calendar day", () => {
    expect(localDateString(new Date(2026, 11, 7, 23, 59))).toBe("2026-12-07");
    expect(localDateString(new Date(2026, 0, 1, 0, 1))).toBe("2026-01-01");
  });

  it("stores noon UTC so the day never shifts", () => {
    expect(decidedAtFromDate("2026-12-27")).toBe("2026-12-27T12:00:00.000Z");
  });

  it("shows the same day that was picked", () => {
    expect(formatDecisionDate(decidedAtFromDate("2026-12-27"))).toBe("Dec 27, 2026");
    expect(formatDecisionDate(decidedAtFromDate("2026-01-01"))).toBe("Jan 1, 2026");
  });
});