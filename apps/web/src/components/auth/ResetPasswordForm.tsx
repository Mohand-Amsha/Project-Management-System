"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { isAxiosError } from "axios";
import { LinkIcon, Lock, LockKeyhole, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { getApiErrorMessage } from "@/lib/api";
import { authService } from "@/services/auth.service";
import { AuthCard } from "./AuthCard";
import { AuthInput } from "./AuthInput";
import { AuthTransitionLink } from "./AuthTransitionLink";
import { PasswordStrength } from "./PasswordStrength";
import { SubmitButton, type SubmitStatus } from "./SubmitButton";

const schema = z
  .object({
    password: z.string().min(8, "Use at least 8 characters").max(72, "Use 72 characters or fewer"),
    confirm: z.string().min(1, "Repeat your password"),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don't match" });
type Values = z.infer<typeof schema>;

function InvalidLink() {
  return (
    <AuthCard
      icon={LinkIcon}
      title="This link is not valid"
      description="It may have expired or already been used. Request a new one and try again."
      footer={
        <AuthTransitionLink href="/login" arrow="back" className="text-foreground">
          Back to Sign in
        </AuthTransitionLink>
      }
    >
      <AuthTransitionLink
        href="/forgot-password"
        arrow="forward"
        className="auth-cta w-full justify-center rounded-xl py-3 text-sm font-semibold text-white"
      >
        Request a new link
      </AuthTransitionLink>
    </AuthCard>
  );
}

export function ResetPasswordForm({ token }: { token?: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [shake, setShake] = useState(0);
  const [invalid, setInvalid] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: { password: "", confirm: "" },
  });

  const password = useWatch({ control, name: "password" });
  const confirm = useWatch({ control, name: "confirm" });
  const mismatch = confirm.length > 0 && confirm !== password;
  const matches = confirm.length > 0 && confirm === password && password.length >= 8;

  if (!token || invalid) return <InvalidLink />;

  const onSubmit = async ({ password }: Values) => {
    setStatus("loading");
    try {
      await authService.resetPassword({ token, password });
      setStatus("success");
      toast.success("Password updated. Sign in with your new password.");
      router.push("/login");
    } catch (err) {
      setStatus("idle");
      if (isAxiosError(err) && err.response?.status === 400 && /link/i.test(getApiErrorMessage(err))) {
        setInvalid(true);
        return;
      }
      setShake((n) => n + 1);
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <AuthCard
      icon={LockKeyhole}
      title="Choose a new password"
      description="Pick something you haven't used before."
    >
      <form onSubmit={handleSubmit(onSubmit, () => setShake((n) => n + 1))} noValidate className="space-y-1">
        <AuthInput
          label="New password"
          icon={Lock}
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          shake={shake}
          {...register("password")}
        />
        <PasswordStrength value={password} />
        <AuthInput
          label="Confirm password"
          icon={ShieldCheck}
          type="password"
          autoComplete="new-password"
          error={errors.confirm?.message}
          softError={mismatch ? "Passwords don't match" : undefined}
          success={matches ? "Passwords match" : undefined}
          shake={shake}
          {...register("confirm")}
        />
        <div className="pt-2">
          <SubmitButton status={status} loadingLabel="Saving…" successLabel="Password updated">
            Update password
          </SubmitButton>
        </div>
      </form>
    </AuthCard>
  );
}