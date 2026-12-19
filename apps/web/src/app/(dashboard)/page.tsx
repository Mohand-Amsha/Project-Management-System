"use client";

import { AlertTriangle, CalendarClock, CheckCircle2, ListTodo } from "lucide-react";

import { RecentProjects } from "@/components/dashboard/RecentProjects";
import { StatCard } from "@/components/dashboard/StatCard";
import { StatusBreakdown } from "@/components/dashboard/StatusBreakdown";
import { UpcomingTasks } from "@/components/dashboard/UpcomingTasks";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { useAuth } from "@/context/AuthContext";
import { useDashboard } from "@/hooks/useDashboard";

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, isLoading, isError } = useDashboard();

  if (isLoading) return <LoadingSpinner />;
  if (isError || !data) {
    return <div className="text-red-500">Failed to load the dashboard.</div>;
  }

  const firstName = user?.name?.split(" ")[0];
  const { stats } = data;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">{firstName ? `Welcome back, ${firstName}` : "Dashboard"}</h1>
        <p className="text-muted-foreground">
          Here is what is happening across your {stats.projects}{" "}
          {stats.projects === 1 ? "project" : "projects"}.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Open tasks" value={stats.openAssigned} icon={ListTodo} />
        <StatCard label="Overdue" value={stats.overdue} icon={AlertTriangle} alert />
        <StatCard label="Due this week" value={stats.dueThisWeek} icon={CalendarClock} />
        <StatCard label="Done in last 7 days" value={stats.completedLast7Days} icon={CheckCircle2} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <UpcomingTasks tasks={data.upcomingTasks} className="lg:col-span-2" />
        <StatusBreakdown counts={data.statusBreakdown} />
      </div>

      <RecentProjects projects={data.recentProjects} />
    </div>
  );
}