"use client";

import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

const STEPS = [
  { title: "Create your workspace", text: "Sign up and name your organization. It takes under a minute." },
  { title: "Add a project and tasks", text: "Break the work into tasks, set dates, priorities and who owns each one." },
  { title: "Invite your team", text: "Send an invite link. Everyone sees the same board, updated live." },
];

// A step lights up once the line has reached it
const THRESHOLDS = [0.08, 0.5, 0.92];

export function HowItWorks() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 55%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.3 });
  const [reached, setReached] = useState(0);

  useMotionValueEvent(progress, "change", (v) => {
    setReached(THRESHOLDS.filter((t) => v >= t).length);
  });

  // People who asked for less motion see the finished state at once
  const shown = reduce ? STEPS.length : reached;

  return (
    <ol ref={ref} className="relative grid gap-10 md:grid-cols-3 md:gap-8">
      {/* Track and fill: vertical on phones, horizontal from md up */}
      <div aria-hidden="true" className="absolute bottom-6 left-[1.1rem] top-6 w-px bg-border md:hidden">
        <motion.div style={{ scaleY: reduce ? 1 : progress, originY: 0 }} className="h-full w-full bg-gradient-to-b from-violet-500 to-emerald-400" />
      </div>
      <div aria-hidden="true" className="absolute left-[16.6%] right-[16.6%] top-[1.1rem] hidden h-px bg-border md:block">
        <motion.div style={{ scaleX: reduce ? 1 : progress, originX: 0 }} className="h-full w-full bg-gradient-to-r from-violet-500 to-emerald-400" />
      </div>

      {STEPS.map((s, i) => {
        const done = i < shown;
        return (
          <li key={s.title} className="relative flex gap-4 md:flex-col md:items-center md:text-center">
            <span
              className={cn(
                "relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-semibold transition-colors duration-300",
                done ? "border-transparent bg-violet-600 text-white shadow-lg shadow-violet-500/30" : "bg-background text-muted-foreground"
              )}
            >
              {done ? <Check className="h-4 w-4" aria-hidden="true" /> : i + 1}
              <span className="sr-only">Step {i + 1}:</span>
            </span>
            <div className="md:max-w-[16rem]">
              <h3 className={cn("font-semibold transition-colors duration-300", !done && "text-muted-foreground")}>{s.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
