import { useSyncExternalStore } from "react";
import { toast } from "sonner";

export type PomodoroMode = "focus" | "short" | "long";

export const MODE_MS: Record<PomodoroMode, number> = {
  focus: 25 * 60_000,
  short: 5 * 60_000,
  long: 15 * 60_000,
};
export const MODE_LABEL: Record<PomodoroMode, string> = { focus: "Focus", short: "Short break", long: "Long break" };

export interface PomodoroTask {
  id: string;
  key: string;
  title: string;
}

export interface PomodoroState {
  mode: PomodoroMode;
  running: boolean;
  /** Timestamp (ms) when the running timer ends */
  endsAt: number | null;
  /** Time left while paused or idle */
  remainingMs: number;
  /** Time of the last tick (so components never need Date.now) */
  now: number;
  /** Finished focus sessions */
  sessions: number;
  task: PomodoroTask | null;
}

const INITIAL: PomodoroState = {
  mode: "focus",
  running: false,
  endsAt: null,
  remainingMs: MODE_MS.focus,
  now: 0,
  sessions: 0,
  task: null,
};

/*
 * The timer lives outside React, so it keeps running while you switch tabs or
 * pages in the app. (A full page reload resets it.)
 */
let state: PomodoroState = INITIAL;
let timer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function set(patch: Partial<PomodoroState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function stopTimer() {
  if (timer) clearInterval(timer);
  timer = null;
}

/** Milliseconds left right now (from the last tick when running). */
export function msLeft(s: PomodoroState): number {
  return s.running && s.endsAt !== null ? Math.max(0, s.endsAt - s.now) : s.remainingMs;
}

function beep() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 660;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
    osc.onended = () => void ctx.close();
  } catch {
    /* sound is optional */
  }
}

function nextMode(wasFocus: boolean, sessions: number): PomodoroMode {
  if (!wasFocus) return "focus";
  return sessions > 0 && sessions % 4 === 0 ? "long" : "short";
}

function advance(finished: boolean) {
  stopTimer();
  const wasFocus = state.mode === "focus";
  const sessions = wasFocus && finished ? state.sessions + 1 : state.sessions;
  const mode = nextMode(wasFocus, sessions);
  set({ mode, sessions, running: false, endsAt: null, remainingMs: MODE_MS[mode] });
  if (finished) {
    beep();
    if (wasFocus) toast.success(`Focus session done. Take a ${mode === "long" ? "long" : "short"} break.`);
    else toast.success("Break over. Ready for the next focus session?");
  }
}

function tick() {
  if (!state.running || state.endsAt === null) return;
  const now = Date.now();
  const left = state.endsAt - now;
  if (left <= 0) return advance(true);
  // Only re-render when the visible second changes
  if (Math.ceil(left / 1000) !== Math.ceil((state.endsAt - state.now) / 1000)) set({ now });
}

export const pomodoro = {
  start() {
    if (state.running) return;
    const now = Date.now();
    set({ running: true, now, endsAt: now + state.remainingMs });
    stopTimer();
    timer = setInterval(tick, 250);
  },
  pause() {
    if (!state.running) return;
    const left = state.endsAt === null ? state.remainingMs : Math.max(0, state.endsAt - Date.now());
    stopTimer();
    set({ running: false, endsAt: null, remainingMs: left });
  },
  toggle() {
    if (state.running) pomodoro.pause();
    else pomodoro.start();
  },
  reset() {
    stopTimer();
    set({ running: false, endsAt: null, remainingMs: MODE_MS[state.mode] });
  },
  setMode(mode: PomodoroMode) {
    stopTimer();
    set({ mode, running: false, endsAt: null, remainingMs: MODE_MS[mode] });
  },
  /** Jump to the next phase without counting a finished session. */
  skip() {
    advance(false);
  },
  setTask(task: PomodoroTask | null) {
    set({ task });
  },
  /** Tests only */
  _reset() {
    stopTimer();
    state = INITIAL;
    listeners.forEach((l) => l());
  },
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Current state outside React (also used by tests). */
export const getPomodoroState = (): PomodoroState => state;

export function usePomodoro(): PomodoroState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => INITIAL
  );
}