"use client";

import { motion, type TargetAndTransition } from "framer-motion";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { rememberPath, resolveCue, type AuthCue } from "@/components/auth/auth-motion";

/** Where the page starts before it settles to its resting place. */
const START: Record<AuthCue, TargetAndTransition> = {
  "to-register": { opacity: 0, x: 28, rotateY: -6, skewX: -1.5 },
  "to-login": { opacity: 0, x: -28, rotateY: 6, skewX: 1.5 },
  "to-forgot": { opacity: 0, scale: 0.97, y: 12 },
  "from-forgot": { opacity: 0, scale: 1.02, y: -10 },
  none: { opacity: 0, y: 8 },
};

const REST: TargetAndTransition = { opacity: 1, x: 0, y: 0, scale: 1, rotateY: 0, skewX: 0 };

/**
 * Re-mounts on every navigation inside (auth). Only the page content moves;
 * the card, tabs and background stay put. Only transform + opacity animate.
 */
export default function AuthTemplate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "";
  const [cue] = useState<AuthCue>(() => resolveCue(pathname));

  useEffect(() => {
    rememberPath(pathname);
  }, [pathname]);

  return (
    <motion.div
      initial={START[cue]}
      animate={REST}
      transition={{ duration: cue === "none" ? 0.18 : 0.24, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformPerspective: 900 }}
    >
      {children}
    </motion.div>
  );
}