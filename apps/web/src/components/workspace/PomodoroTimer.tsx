"use client";

import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { useEffect } from "react";

import { MODE_LABEL, MODE_MS, msLeft, pomodoro, usePomodoro, type PomodoroMode } from "@/lib/pomodoro";
import { cn } from "@/lib/utils";

const MODES: PomodoroMode[] = ["focus", "short", "long"];

function format(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Compact Pomodoro: 25 / 5 / 15 minutes, keeps running while you change tabs. */
export function PomodoroTimer({ className }: { className?: string }) {
  const s = usePomodoro();
  const left = msLeft(s);
  const progress = 1 - left / MODE_MS[s.mode];
  const time = format(left);

  // Show the countdown in the browser tab while it runs
  useEffect(() => {
    if (!s.running) return;
    const original = document.title;
    document.title = `${time} · ${MODE_LABEL[s.mode]}`;
    return () => {
      document.title = original;
    };
  }, [s.running, s.mode, time]);

  return (
    <section
      aria-label="Pomodoro timer"
      className={cn("rounded-2xl border border-border bg-card p-4", className)}
    >
      <div role="tablist" aria-label="Timer mode" className="flex gap-1 text-xs font-medium">
        {MODES.map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={s.mode === m}
            onClick={() => pomodoro.setMode(m)}
            className={cn(
              "rounded-full px-2.5 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-ring",
              s.mode === m ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {MODE_LABEL[m]}
          </button>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <div>
          <p
            className="text-4xl font-semibold leading-none tabular-nums tracking-tight"
            role="timer"
            aria-live="off"
            aria-label={`${time} left`}
          >
            {time}
          </p>
          <p className="mt-2 max-w-[11rem] truncate text-xs text-muted-foreground" title={s.task ? `${s.task.key} ${s.task.title}` : undefined}>
            {s.task ? (
              <>
                <span className="font-medium text-foreground">{s.task.key}</span> {s.task.title}
              </>
            ) : (
              "Pick a task to focus on"
            )}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => pomodoro.reset()}
            aria-label="Reset timer"
            title="Reset"
            className="grid size-8 place-items-center rounded-full text-muted-foreground transition-[transform,color] hover:text-foreground active:scale-90 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <RotateCcw className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => pomodoro.toggle()}
            aria-label={s.running ? "Pause timer" : "Start timer"}
            className="grid size-11 place-items-center rounded-full bg-foreground text-background transition-transform active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {s.running ? <Pause className="size-5" aria-hidden /> : <Play className="size-5 translate-x-px" aria-hidden />}
          </button>
          <button
            type="button"
            onClick={() => pomodoro.skip()}
            aria-label="Skip to next phase"
            title="Skip"
            className="grid size-8 place-items-center rounded-full text-muted-foreground transition-[transform,color] hover:text-foreground active:scale-90 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <SkipForward className="size-4" aria-hidden />
          </button>
        </div>
      </div>

      {/* Progress (scaleX) and finished sessions */}
      <div className="mt-4 flex items-center gap-3">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div
            className="h-full origin-left rounded-full bg-foreground/70 transition-transform duration-500 ease-linear"
            style={{ transform: `scaleX(${Math.min(1, Math.max(0, progress))})` }}
          />
        </div>
        <div className="flex items-center gap-1" title={`${s.sessions} focus session${s.sessions === 1 ? "" : "s"} done`}>
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={cn("size-1.5 rounded-full", i < s.sessions % 4 || (s.sessions > 0 && s.sessions % 4 === 0) ? "bg-foreground" : "bg-muted-foreground/30")}
            />
          ))}
          <span className="sr-only">{s.sessions} sessions done</span>
        </div>
      </div>
    </section>
  );
}