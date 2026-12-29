"use client";

import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

/**
 * Wraps a button so it leans towards the mouse pointer and shows a moving glow border.
 * The padded area around it is part of the target, so the pull starts before the pointer touches it.
 */
export function MagneticButton({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 16, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 220, damping: 16, mass: 0.4 });

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * 0.22);
    y.set((e.clientY - (r.top + r.height / 2)) * 0.3);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <div onPointerMove={onMove} onPointerLeave={reset} className="-m-4 inline-block p-4">
      <motion.div style={{ x: sx, y: sy }} className="group relative inline-block">
        {/* Soft glow that grows on hover */}
        <span
          aria-hidden="true"
          className="pf-glow-border absolute -inset-1 rounded-2xl opacity-40 blur-lg transition-opacity duration-300 group-hover:opacity-90"
        />
        {/* Crisp moving border */}
        <span aria-hidden="true" className="pf-glow-border absolute -inset-px rounded-[0.95rem]" />
        <span className="relative block rounded-[0.8rem] bg-background p-px">{children}</span>
      </motion.div>
    </div>
  );
}
