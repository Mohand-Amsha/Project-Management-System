"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { getApiErrorMessage } from "@/lib/api";
import { authService } from "@/services/auth.service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

const schema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters").max(72),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    message: "Passwords do not match",
    path: ["confirm"],
  });
type Values = z.infer<typeof schema>;

function InvalidLink() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">This link is not valid</CardTitle>
        <CardDescription>
          The reset link is invalid, has expired, or was already used. Ask for a new one.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <Link href="/forgot-password" className="font-medium text-primary hover:underline">
          Send a new reset link
        </Link>
        <div>
          <Link href="/login" className="text-muted-foreground hover:underline">
            Back to sign in
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export function ResetPasswordForm({ token }: { token?: string }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [linkRejected, setLinkRejected] = useState(false);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirm: "" },
  });

  const onSubmit = async ({ password }: Values) => {
    if (!token) return;
    setSubmitting(true);
    try {
      await authService.resetPassword({ token, password });
      toast.success("Password updated. Sign in with your new password.");
      router.push("/login");
    } catch (err) {
      // 400 = the server does not accept this link (used, expired or made up)
      if (axios.isAxiosError(err) && err.response?.status === 400 && /link/i.test(getApiErrorMessage(err))) {
        setLinkRejected(true);
      } else {
        toast.error(getApiErrorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!token || linkRejected) return <InvalidLink />;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">Choose a new password</CardTitle>
        <CardDescription>Use at least 8 characters.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New password</FormLabel>
                  <FormControl>
                    <Input type="password" autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirm"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm new password</FormLabel>
                  <FormControl>
                    <Input type="password" autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Update password
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}