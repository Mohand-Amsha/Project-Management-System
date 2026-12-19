import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatFileSize, getInitials, isOverdue, timeAgo } from "./format";

describe("getInitials", () => {
  it("uses the first and last name", () => {
    expect(getInitials("Sara Ali Hassan")).toBe("SH");
  });

  it("uses two letters of a single name", () => {
    expect(getInitials("mohanad")).toBe("MO");
  });

  it("copes with extra spaces and empty names", () => {
    expect(getInitials("  Sara   Ali ")).toBe("SA");
    expect(getInitials("   ")).toBe("?");
  });
});

describe("formatFileSize", () => {
  it("formats bytes, kilobytes and megabytes", () => {
    expect(formatFileSize(0)).toBe("0 B");
    expect(formatFileSize(1023)).toBe("1023 B");
    expect(formatFileSize(1536)).toBe("1.5 KB");
    expect(formatFileSize(3.4 * 1024 * 1024)).toBe("3.4 MB");
  });
});

describe("timeAgo and isOverdue", () => {
  const NOW = new Date("2026-06-15T12:00:00Z");

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => vi.useRealTimers());

  const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();
  const MIN = 60_000;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;

  it("says 'just now' under a minute", () => {
    expect(timeAgo(ago(20_000))).toBe("just now");
  });

  it("counts minutes, hours and days", () => {
    expect(timeAgo(ago(5 * MIN))).toBe("5 min ago");
    expect(timeAgo(ago(3 * HOUR))).toBe("3 h ago");
    expect(timeAgo(ago(2 * DAY))).toBe("2 d ago");
  });

  it("never shows a negative time for a date slightly in the future", () => {
    expect(timeAgo(new Date(NOW.getTime() + 5_000).toISOString())).toBe("just now");
  });

  it("a past due date is overdue unless the task is done", () => {
    expect(isOverdue(ago(DAY), "todo")).toBe(true);
    expect(isOverdue(ago(DAY), "done")).toBe(false);
  });

  it("a future or missing due date is not overdue", () => {
    expect(isOverdue(new Date(NOW.getTime() + DAY).toISOString(), "in_progress")).toBe(false);
    expect(isOverdue(null, "todo")).toBe(false);
    expect(isOverdue(undefined, "todo")).toBe(false);
  });
});