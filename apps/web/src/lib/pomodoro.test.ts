import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getPomodoroState as get, MODE_MS, msLeft, pomodoro } from "./pomodoro";
import { toast } from "sonner";

vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

describe("pomodoro", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-27T10:00:00Z"));
    pomodoro._reset();
    vi.mocked(toast.success).mockClear();
  });
  afterEach(() => {
    pomodoro._reset();
    vi.useRealTimers();
  });

  it("counts down while running", () => {
    pomodoro.start();
    vi.advanceTimersByTime(10_000);
    expect(get().running).toBe(true);
    expect(msLeft(get())).toBe(MODE_MS.focus - 10_000);
  });

  it("pauses and resumes without losing time", () => {
    pomodoro.start();
    vi.advanceTimersByTime(60_000);
    pomodoro.pause();
    const left = msLeft(get());
    expect(left).toBe(MODE_MS.focus - 60_000);
    vi.advanceTimersByTime(120_000); // paused: nothing happens
    expect(msLeft(get())).toBe(left);
    pomodoro.start();
    vi.advanceTimersByTime(1_000);
    expect(msLeft(get())).toBe(left - 1_000);
  });

  it("finishes a focus session, counts it and moves to a short break", () => {
    pomodoro.start();
    vi.advanceTimersByTime(MODE_MS.focus + 500);
    const s = get();
    expect(s.sessions).toBe(1);
    expect(s.mode).toBe("short");
    expect(s.running).toBe(false);
    expect(msLeft(s)).toBe(MODE_MS.short);
    expect(toast.success).toHaveBeenCalledTimes(1);
  });

  it("takes a long break after every 4th session", () => {
    for (let i = 0; i < 4; i++) {
      pomodoro.setMode("focus");
      pomodoro.start();
      vi.advanceTimersByTime(MODE_MS.focus + 500);
    }
    expect(get().sessions).toBe(4);
    expect(get().mode).toBe("long");
  });

  it("skip moves on without counting; reset restores the full time", () => {
    pomodoro.start();
    vi.advanceTimersByTime(5_000);
    pomodoro.skip();
    expect(get().sessions).toBe(0);
    expect(get().mode).toBe("short");
    pomodoro.reset();
    expect(msLeft(get())).toBe(MODE_MS.short);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("start twice does not double the timer", () => {
    pomodoro.start();
    pomodoro.start();
    vi.advanceTimersByTime(3_000);
    expect(msLeft(get())).toBe(MODE_MS.focus - 3_000);
  });
});