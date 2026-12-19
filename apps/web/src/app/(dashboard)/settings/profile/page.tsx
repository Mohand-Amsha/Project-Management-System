"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { useAuth } from "@/context/AuthContext";
import { getApiErrorMessage } from "@/lib/api";
import { getInitials } from "@/lib/format";
import { authService } from "@/services/auth.service";
import type { User } from "@/types/api";

const ROLE_LABELS: Record<User["role"], string> = {
  admin: "Admin",
  pm: "Project manager",
  member: "Member",
};

function ProfileCard({ user }: { user: User }) {
  const { refreshUser } = useAuth();
  const [name, setName] = useState(user.name);

  const save = useMutation({
    mutationFn: () => authService.updateProfile({ name: name.trim() }),
    onSuccess: async () => {
      await refreshUser();
      toast.success("Profile updated");
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const orgName = typeof user.organization === "object" ? user.organization.name : null;
  const trimmed = name.trim();
  const canSave = trimmed.length >= 2 && trimmed !== user.name && !save.isPending;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>This is how your name appears to your teammates.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (canSave) save.mutate();
          }}
        >
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-xl font-semibold text-primary">
              {getInitials(user.name)}
            </div>
            <div>
              <p className="font-medium">{user.name}</p>
              <div className="mt-1 flex items-center gap-2">
                <Badge variant="secondary">{ROLE_LABELS[user.role]}</Badge>
                {orgName && <span className="text-sm text-muted-foreground">{orgName}</span>}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-name">Full name</Label>
            <Input
              id="profile-name"
              value={name}
              maxLength={80}
              onChange={(e) => setName(e.target.value)}
            />
            {trimmed.length < 2 && (
              <p className="text-xs text-red-500">Name must be at least 2 characters.</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-email">Email</Label>
            <Input id="profile-email" value={user.email} disabled />
            <p className="text-xs text-muted-foreground">Your email is used to sign in and cannot be changed here.</p>
          </div>

          <Button type="submit" disabled={!canSave}>
            {save.isPending ? "Saving..." : "Save changes"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function PasswordCard() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");

  const change = useMutation({
    mutationFn: () => authService.changePassword({ currentPassword: current, newPassword: next }),
    onSuccess: () => {
      toast.success("Password updated");
      setCurrent("");
      setNext("");
      setConfirm("");
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const tooShort = next.length > 0 && next.length < 8;
  const mismatch = confirm.length > 0 && confirm !== next;
  const canSubmit =
    current.length > 0 && next.length >= 8 && confirm === next && !change.isPending;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Password</CardTitle>
        <CardDescription>Use at least 8 characters.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (canSubmit) change.mutate();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="pw-current">Current password</Label>
            <Input
              id="pw-current"
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pw-new">New password</Label>
            <Input
              id="pw-new"
              type="password"
              autoComplete="new-password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
            />
            {tooShort && <p className="text-xs text-red-500">At least 8 characters.</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pw-confirm">Confirm new password</Label>
            <Input
              id="pw-confirm"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
            {mismatch && <p className="text-xs text-red-500">Passwords do not match.</p>}
          </div>
          <Button type="submit" disabled={!canSubmit}>
            {change.isPending ? "Updating..." : "Update password"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export default function ProfileSettingsPage() {
  const { user, isLoading } = useAuth();

  if (isLoading || !user) return <LoadingSpinner />;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          href="/settings"
          className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Settings
        </Link>
        <h1 className="text-3xl font-bold">Profile</h1>
        <p className="text-muted-foreground">Manage your personal details and password.</p>
      </div>

      <ProfileCard user={user} />
      <PasswordCard />
    </div>
  );
}