"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Lock, Mail, ShieldCheck, User, UserPlus } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { useAuth } from "@/context/AuthContext";
import { getApiErrorMessage } from "@/lib/api";
import { AuthCard } from "./AuthCard";
import { AuthInput } from "./AuthInput";
import { AuthTransitionLink } from "./AuthTransitionLink";
import { PasswordStrength } from "./PasswordStrength";
import { SubmitButton, type SubmitStatus } from "./SubmitButton";

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Use at least 2 characters").max(80, "Use 80 characters or fewer"),
    email: z.string().min(1, "Enter your email").email("That doesn't look like an email address"),
    organizationName: z
      .string()
      .trim()
      .min(2, "Use at least 2 characters")
      .max(100, "Use 100 characters or fewer"),
    password: z.string().min(8, "Use at least 8 characters").max(72, "Use 72 characters or fewer"),
    confirm: z.string().min(1, "Repeat your password"),
  })
  .refine((v) => v.password === v.confirm, {
    path: ["confirm"],
    message: "Passwords don't match",
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterForm() {
  const { register: signUp } = useAuth();
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [shake, setShake] = useState(0);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: "onTouched",
    defaultValues: { name: "", email: "", organizationName: "", password: "", confirm: "" },
  });

  const password = useWatch({ control, name: "password" });
  const confirm = useWatch({ control, name: "confirm" });
  // Instant feedback while typing (no shake; the shake is for submit/blur)
  const mismatch = confirm.length > 0 && confirm !== password;
  const matches = confirm.length > 0 && confirm === password && password.length >= 8;

  const onSubmit = async (values: RegisterFormValues) => {
    setStatus("loading");
    try {
      // the confirm field is client-only: the API never sees it
      await signUp({
        name: values.name,
        email: values.email,
        organizationName: values.organizationName,
        password: values.password,
      });
      setStatus("success");
      toast.success("Account created. Welcome aboard!");
    } catch (err) {
      setStatus("idle");
      setShake((n) => n + 1);
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <AuthCard
      icon={UserPlus}
      title="Create your account"
      description="Set up a workspace for your team in a minute."
      footer={
        <>
          Already have an account?{" "}
          <AuthTransitionLink href="/login" arrow="back" className="text-foreground">
            Sign in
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
          label="Full name"
          icon={User}
          autoComplete="name"
          error={errors.name?.message}
          shake={shake}
          {...register("name")}
        />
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
          label="Workspace name"
          icon={Building2}
          autoComplete="organization"
          hint="Your team or company. You can invite people later."
          error={errors.organizationName?.message}
          shake={shake}
          {...register("organizationName")}
        />
        <AuthInput
          label="Password"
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
          <SubmitButton status={status} loadingLabel="Creating account…" successLabel="Account created">
            Create account
          </SubmitButton>
        </div>
      </form>
    </AuthCard>
  );
}