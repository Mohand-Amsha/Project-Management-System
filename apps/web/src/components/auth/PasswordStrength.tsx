"use client";

import { motion } from "framer-motion";
import { Check, Circle } from "lucide-react";

import { cn } from "@/lib/utils";

const RULES = [
  { id: "len", label: "8+ characters", test: (v: string) => v.length >= 8 },
  { id: "case", label: "Upper & lower case", test: (v: string) => /[a-z]/.test(v) && /[A-Z]/.test(v) },
  { id: "num", label: "A number", test: (v: string) => /\d/.test(v) },
  { id: "sym", label: "A symbol", test: (v: string) => /[^A-Za-z0-9]/.test(v) },
];

const LEVELS = [
  { label: "Too short", bar: "bg-muted-foreground/40", text: "text-muted-foreground" },
  { label: "Weak", bar: "bg-red-500", text: "text-red-600 dark:text-red-400" },
  { label: "Fair", bar: "bg-orange-500", text: "text-orange-600 dark:text-orange-400" },
  { label: "Good", bar: "bg-yellow-500", text: "text-yellow-700 dark:text-yellow-400" },
  { label: "Strong", bar: "bg-emerald-500", text: "text-emerald-600 dark:text-emerald-400" },
];

export function passwordScore(value: string): number {
  return RULES.filter((r) => r.test(value)).length;
}

/** 4 segments (scaleX only) + a short requirement checklist. */
export function PasswordStrength({ value }: { value: string }) {
  const score = passwordScore(value);
  const level = value ? LEVELS[score] : null;

  return (
    <div className="mb-1 mt-1 space-y-2 rounded-xl border border-border/60 bg-muted/30 p-3">
      <div className="flex items-center gap-3">
        <div className="grid flex-1 grid-cols-4 gap-1.5" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-1.5 overflow-hidden rounded-full bg-muted">
              <motion.div
                className={cn("h-full origin-left rounded-full", level?.bar)}
                initial={false}
                animate={{ scaleX: value && i < score ? 1 : 0 }}
                transition={{ duration: 0.2, delay: i * 0.03 }}
              />
            </div>
          ))}
        </div>
        <span aria-live="polite" className={cn("w-16 text-right text-xs font-medium", level?.text ?? "text-muted-foreground")}>
          {level ? level.label : "Strength"}
        </span>
      </div>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        {RULES.map((r) => {
          const ok = r.test(value);
          return (
            <li
              key={r.id}
              className={cn("flex items-center gap-1.5", ok ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground")}
            >
              {ok ? <Check className="size-3.5" aria-hidden /> : <Circle className="size-3 opacity-60" aria-hidden />}
              <span>{r.label}</span>
              <span className="sr-only">{ok ? "(done)" : "(missing)"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}