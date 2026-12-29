"use client";

import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { Check, Eye, EyeOff, TriangleAlert, type LucideIcon } from "lucide-react";
import {
  forwardRef,
  useEffect,
  useId,
  useState,
  type FocusEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
} from "react";

import { cn } from "@/lib/utils";

export interface AuthInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "placeholder"> {
  label: string;
  icon: LucideIcon;
  /** Validation message. Shakes the field when it appears or changes. */
  error?: string;
  /** Live message that does not shake (e.g. "passwords don't match" while typing). */
  softError?: string;
  /** Neutral help text. */
  hint?: string;
  /** Positive message with a check mark. */
  success?: string;
  /** Raise this number to shake the field again (used on an invalid submit). */
  shake?: number;
}

/**
 * Text field with a floating label, a left icon that tints on focus, an
 * inline message line (always reserved, so nothing jumps), and for
 * type="password": show/hide toggle + Caps Lock badge.
 */
export const AuthInput = forwardRef<HTMLInputElement, AuthInputProps>(function AuthInput(
  { label, icon: Icon, error, softError, hint, success, shake = 0, type = "text", className, id, onBlur, onKeyDown, onKeyUp, ...rest },
  ref
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const msgId = `${inputId}-msg`;
  const isPassword = type === "password";
  const [visible, setVisible] = useState(false);
  const [caps, setCaps] = useState(false);
  const controls = useAnimationControls();

  // Shake only when an error appears/changes or a submit fails.
  useEffect(() => {
    if (!error && shake === 0) return;
    controls.start({ x: [-6, 6, -4, 4, 0], transition: { duration: 0.26, ease: "easeInOut" } });
  }, [error, shake, controls]);

  const shownError = error ?? softError;
  const message = shownError ?? success ?? hint;

  const trackCaps = (e: KeyboardEvent<HTMLInputElement>) => {
    if (isPassword && typeof e.getModifierState === "function") {
      setCaps(e.getModifierState("CapsLock"));
    }
  };

  return (
    <div className={cn("auth-field", className)} data-invalid={shownError ? "true" : undefined}>
      <motion.div animate={controls} className="relative">
        <Icon aria-hidden className="auth-icon pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2" />
        <input
          ref={ref}
          id={inputId}
          type={isPassword && visible ? "text" : type}
          placeholder=" "
          aria-invalid={shownError ? true : undefined}
          aria-describedby={message ? msgId : undefined}
          className={cn("auth-input peer", isPassword && "pr-11")}
          onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
            trackCaps(e);
            onKeyDown?.(e);
          }}
          onKeyUp={(e: KeyboardEvent<HTMLInputElement>) => {
            trackCaps(e);
            onKeyUp?.(e);
          }}
          onBlur={(e: FocusEvent<HTMLInputElement>) => {
            setCaps(false);
            onBlur?.(e);
          }}
          {...rest}
        />
        <label htmlFor={inputId} className="auth-label">
          {label}
        </label>

        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            className="auth-toggle absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md active:scale-90"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={visible ? "off" : "on"}
                initial={{ opacity: 0, scale: 0.6, rotate: -25 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.6, rotate: 25 }}
                transition={{ duration: 0.12 }}
                className="grid place-items-center"
              >
                {visible ? <EyeOff className="size-[18px]" aria-hidden /> : <Eye className="size-[18px]" aria-hidden />}
              </motion.span>
            </AnimatePresence>
          </button>
        )}
      </motion.div>

      {/* Message line: height is reserved so errors never push the form around */}
      <div className="flex min-h-[1.375rem] items-start justify-between gap-3 px-1 pt-1 text-xs">
        <p
          id={msgId}
          role={error ? "alert" : undefined}
          aria-live="polite"
          className={cn(
            "flex items-center gap-1",
            shownError ? "text-destructive" : success ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
          )}
        >
          {!shownError && success && <Check className="size-3.5" aria-hidden />}
          {message}
        </p>
        <AnimatePresence>
          {caps && (
            <motion.span
              key="caps"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.12 }}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 font-medium text-amber-700 dark:text-amber-300"
            >
              <TriangleAlert className="size-3" aria-hidden />
              Caps Lock is on
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
});