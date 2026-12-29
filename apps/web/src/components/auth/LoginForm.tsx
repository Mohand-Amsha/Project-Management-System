"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, Lock, Mail } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { useAuth } from "@/context/AuthContext";
import { getApiErrorMessage } from "@/lib/api";
import { AuthCard } from "./AuthCard";
import { AuthInput } from "./AuthInput";
import { AuthTransitionLink } from "./AuthTransitionLink";
import { SubmitButton, type SubmitStatus } from "./SubmitButton";

const loginSchema = z.object({
  email: z.string().min(1, "Enter your email").email("That doesn't look like an email address"),
  password: z.string().min(1, "Enter your password"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const { login } = useAuth();
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [shake, setShake] = useState(0);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: "onTouched",
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setStatus("loading");
    try {
      await login(values); // AuthContext stores the tokens and navigates right away
      setStatus("success");
      toast.success("Welcome back!");
    } catch (err) {
      setStatus("idle");
      setShake((n) => n + 1);
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <AuthCard
      icon={KeyRound}
      title="Welcome back"
      description="Sign in to pick up where you left off."
      footer={
        <>
          New to ProjectFlow?{" "}
          <AuthTransitionLink href="/register" arrow="forward" className="text-foreground">
            Create an account
          </AuthTransitionLink>
        </>
      }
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
        <AuthInput
          label="Password"
          icon={Lock}
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          shake={shake}
          {...register("password")}
        />
        <div className="-mt-1 flex justify-end pb-3">
          <AuthTransitionLink href="/forgot-password" className="text-sm text-muted-foreground hover:text-foreground">
            Forgot password?
          </AuthTransitionLink>
        </div>
        <SubmitButton status={status} loadingLabel="Signing in…" successLabel="Signed in">
          Sign in
        </SubmitButton>
      </form>
    </AuthCard>
  );
}