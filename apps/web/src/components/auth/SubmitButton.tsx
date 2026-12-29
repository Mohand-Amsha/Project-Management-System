"use client";

import { motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type SubmitStatus = "idle" | "loading" | "success";

interface SubmitButtonProps {
  status: SubmitStatus;
  children: ReactNode;
  loadingLabel?: string;
  successLabel?: string;
  className?: string;
}

/**
 * Primary call to action. All three states sit in the same grid cell, so the
 * button is always as wide as its widest label: no layout shift while loading.
 * The press squeeze and the state swaps use transform/opacity only.
 */
export function SubmitButton({
  status,
  children,
  loadingLabel = "Please wait…",
  successLabel = "Done",
  className,
}: SubmitButtonProps) {
  const loading = status === "loading";
  const layer = (active: boolean) => ({
    animate: { opacity: active ? 1 : 0, y: active ? 0 : 6 },
    transition: { duration: 0.18 },
    "aria-hidden": !active,
  });

  return (
    <motion.button
      type="submit"
      disabled={loading}
      aria-busy={loading}
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.12 }}
      className={cn("auth-cta group/cta relative w-full overflow-hidden rounded-xl text-sm font-semibold text-white", className)}
    >
      <span aria-hidden className="auth-sheen pointer-events-none absolute inset-0" />
      <span className="relative grid place-items-center py-3">
        <motion.span className="col-start-1 row-start-1 flex items-center gap-2" {...layer(status === "idle")}>
          {children}
        </motion.span>
        <motion.span className="col-start-1 row-start-1 flex items-center gap-2" {...layer(loading)}>
          <Loader2 className="size-4 animate-spin" aria-hidden />
          {loadingLabel}
        </motion.span>
        <motion.span className="col-start-1 row-start-1 flex items-center gap-2" {...layer(status === "success")}>
          <motion.span
            animate={{ scale: status === "success" ? 1 : 0.5 }}
            transition={{ type: "spring", stiffness: 500, damping: 18 }}
            className="grid place-items-center"
          >
            <Check className="size-4" aria-hidden />
          </motion.span>
          {successLabel}
        </motion.span>
      </span>
      <span className="sr-only" role="status" aria-live="polite">
        {loading ? loadingLabel : status === "success" ? successLabel : ""}
      </span>
    </motion.button>
  );
}