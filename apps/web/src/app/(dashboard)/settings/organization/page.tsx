"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, FolderKanban, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { useAuth } from "@/context/AuthContext";
import { useOrganization, useUpdateOrganization } from "@/hooks/useOrganization";
import { formatDate } from "@/lib/format";
import type { OrganizationDetails } from "@/types/organization";

const PLAN_LABELS: Record<OrganizationDetails["plan"], string> = {
  free: "Free",
  pro: "Pro",
  enterprise: "Enterprise",
};

function OrganizationForm({ org, canEdit }: { org: OrganizationDetails; canEdit: boolean }) {
  const update = useUpdateOrganization();
  const [name, setName] = useState(org.name);

  const trimmed = name.trim();
  const canSave = canEdit && trimmed.length >= 2 && trimmed !== org.name && !update.isPending;

  return (
    <Card>
      <CardHeader>
        <CardTitle>General</CardTitle>
        <CardDescription>
          {canEdit
            ? "The name your team sees across the app."
            : "Only admins can change these details."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (canSave) update.mutate({ name: trimmed });
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="org-name">Organization name</Label>
            <Input
              id="org-name"
              value={name}
              maxLength={100}
              disabled={!canEdit}
              onChange={(e) => setName(e.target.value)}
            />
            {canEdit && trimmed.length < 2 && (
              <p className="text-xs text-red-500">Name must be at least 2 characters.</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="org-slug">Workspace ID</Label>
            <Input id="org-slug" value={org.slug} disabled />
          </div>

          {canEdit && (
            <Button type="submit" disabled={!canSave}>
              {update.isPending ? "Saving..." : "Save changes"}
            </Button>
          )}
        </form>
      </CardContent>
    </Card>
  );
}

export default function OrganizationSettingsPage() {
  const { user } = useAuth();
  const { data: org, isLoading, isError } = useOrganization();

  if (isLoading) return <LoadingSpinner />;
  if (isError || !org) return <div className="text-red-500">Failed to load the organization.</div>;

  const stats = [
    { label: "Active members", value: org.memberCount, icon: Users },
    { label: "Projects", value: org.projectCount, icon: FolderKanban },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          href="/settings"
          className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Settings
        </Link>
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold">Organization</h1>
          <Badge variant="secondary">{PLAN_LABELS[org.plan]} plan</Badge>
        </div>
        <p className="text-muted-foreground">
          Created {formatDate(org.createdAt)} · Owner: {org.owner.name}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <CardContent className="flex items-center justify-between p-5">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="text-3xl font-bold">{value}</p>
              </div>
              <div className="rounded-full bg-muted p-3">
                <Icon className="h-5 w-5 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* key: remount the form when fresh data arrives so the field matches the server */}
      <OrganizationForm key={org.name} org={org} canEdit={user?.role === "admin"} />
    </div>
  );
}