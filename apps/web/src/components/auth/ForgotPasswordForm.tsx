"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { MailCheck, Mail, RotateCcw, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { getApiErrorMessage } from "@/lib/api";
import { authService } from "@/services/auth.service";
import { AuthCard } from "./AuthCard";
import { AuthInput } from "./AuthInput";
import { AuthTransitionLink } from "./AuthTransitionLink";
import { SubmitButton, type SubmitStatus } from "./SubmitButton";

/** The server allows one reset email per minute per address. */
const COOLDOWN_SECONDS = 60;

const schema = z.object({
  email: z.string().min(1, "Enter your email").email("That doesn't look like an email address"),
});
type Values = z.infer<typeof schema>;

export function ForgotPasswordForm() {
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [shake, setShake] = useState(0);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0); // resend cooldown
  const [resending, setResending] = useState(false);

  // One tick per second while the cooldown runs
  useEffect(() => {
    if (seconds <= 0) return;
    const id = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [seconds]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: { email: "" },
  });

  const send = async (email: string) => {
    await authService.forgotPassword(email.trim());
    setSeconds(COOLDOWN_SECONDS);
  };

  const onSubmit = async ({ email }: Values) => {
    setStatus("loading");
    try {
      await send(email);
      setStatus("success");
      setSentTo(email.trim());
    } catch (err) {
      setStatus("idle");
      setShake((n) => n + 1);
      toast.error(getApiErrorMessage(err));
    }
  };

  const resend = async () => {
    if (!sentTo || seconds > 0 || resending) return;
    setResending(true);
    try {
      await send(sentTo);
      toast.success("Another link is on its way");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  const backLink = (
    <AuthTransitionLink href="/login" arrow="back" className="text-foreground">
      Back to Sign in
    </AuthTransitionLink>
  );

  return (
    <AnimatePresence mode="wait" initial={false}>
      {sentTo ? (
        <motion.div
          key="sent"
          initial={{ opacity: 0, scale: 0.97, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.2 }}
        >
          <AuthCard
            icon={MailCheck}
            title="Check your email"
            description={`If an account exists for ${sentTo}, a reset link is on its way. It works for 1 hour.`}
            footer={backLink}
          >
            <div aria-live="polite" className="space-y-3">
              <button
                type="button"
                onClick={resend}
                disabled={seconds > 0 || resending}
                className="auth-secondary flex w-full items-center justify-center gap-2 rounded-xl border border-border py-2.5 text-sm font-medium active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RotateCcw className="size-4" aria-hidden />
                {seconds > 0 ? `Resend link in ${seconds}s` : resending ? "Sending…" : "Resend link"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSentTo(null);
                  setStatus("idle");
                }}
                className="w-full text-center text-sm text-muted-foreground hover:text-foreground"
              >
                Use a different email
              </button>
            </div>
          </AuthCard>
        </motion.div>
      ) : (
        <motion.div key="form" exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
          <AuthCard
            icon={Send}
            title="Reset your password"
            description="Enter the email you signed up with and we'll send you a link."
            footer={backLink}
          >
            <form
              onSubmit={handleSubmit(onSubmit, () => setShake((n) => n + 1))}
              noValidate
              className="space-y-1"
            >
              <AuthInput
                label="Email"
                icon={Mail}
                type="email"
                autoComplete="email"
                inputMode="email"
                error={errors.email?.message}
                shake={shake}
                {...register("email")}
              />
              <SubmitButton status={status} loadingLabel="Sending…" successLabel="Link sent">
                Send reset link
              </SubmitButton>
            </form>
          </AuthCard>
        </motion.div>
      )}
    </AnimatePresence>
  );
}