"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CalendarDays, CalendarRange, KanbanSquare, List, Users } from "lucide-react";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { CreateTaskDialog } from "@/components/tasks/CreateTaskDialog";
import { KanbanBoard } from "@/components/tasks/KanbanBoard";
import { TaskListView } from "@/components/tasks/TaskListView";
import { TaskTimelineView } from "@/components/tasks/TaskTimelineView";
import { TaskCalendarView } from "@/components/tasks/TaskCalendarView";
import { useProject } from "@/hooks/useProject";
import { useTasks } from "@/hooks/useTasks";
import { cn } from "@/lib/utils";

type View = "board" | "list" | "timeline" | "calendar";

const VIEWS: { value: View; label: string; icon: typeof List }[] = [
  { value: "board", label: "Board", icon: KanbanSquare },
  { value: "list", label: "List", icon: List },
  { value: "timeline", label: "Timeline", icon: CalendarRange },
  { value: "calendar", label: "Calendar", icon: CalendarDays },
];

export default function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [view, setView] = useState<View>("board");

  const { data: project, isLoading: projectLoading } = useProject(projectId);
  const { data: tasks, isLoading: tasksLoading, isError: tasksError } = useTasks(projectId);

  if (projectLoading) return <LoadingSpinner />;
  if (!project) return <div className="text-red-500">Failed to load project.</div>;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="h-4 w-4 rounded-full" style={{ backgroundColor: project.color }} />
            <h1 className="text-3xl font-bold">{project.name}</h1>
            <span className="text-sm font-mono text-muted-foreground bg-muted px-2 py-1 rounded">
              {project.key}
            </span>
          </div>
          <p className="text-muted-foreground mt-1">{project.description}</p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href={`/projects/${project._id}/members`}
            className="inline-flex h-9 items-center gap-1.5 rounded-4xl border border-border bg-background px-3 text-sm font-medium hover:bg-muted"
          >
            <Users className="h-4 w-4" /> Members ({project.members.length})
          </Link>
          <CreateTaskDialog projectId={project._id} />
        </div>
      </div>

      <div className="inline-flex rounded-lg border bg-muted/40 p-1" role="tablist" aria-label="Task view">
        {VIEWS.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={view === value}
            onClick={() => setView(value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
              view === value && "bg-background text-foreground shadow-sm"
            )}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tasksLoading ? (
        <LoadingSpinner />
      ) : tasksError ? (
        <div className="text-red-500">Failed to load tasks.</div>
      ) : (
        <>
          {view === "board" && <KanbanBoard projectId={project._id} tasks={tasks ?? []} />}
          {view === "list" && <TaskListView projectId={project._id} tasks={tasks ?? []} />}
          {view === "timeline" && <TaskTimelineView projectId={project._id} tasks={tasks ?? []} />}
          {view === "calendar" && <TaskCalendarView projectId={project._id} tasks={tasks ?? []} />} 
        </>
      )}
    </div>
  );
}