"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";

import { DecisionsDrawer } from "@/components/decisions/DecisionsDrawer";
import { ProjectHeader } from "@/components/projects/ProjectHeader";
import { ProjectPulseBar } from "@/components/projects/ProjectPulseBar";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { KanbanBoard } from "@/components/tasks/KanbanBoard";
import { TaskListView } from "@/components/tasks/TaskListView";
import { TaskCalendarView } from "@/components/tasks/TaskCalendarView";
import { TaskTimelineView } from "@/components/tasks/TaskTimelineView";
import { AssigneeFilter } from "@/components/workspace/AssigneeFilter";
import { ProjectViewSwitcher, type ProjectView } from "@/components/workspace/ProjectViewSwitcher";
import { TaskFocusView } from "@/components/workspace/TaskFocusView";
import { TaskMatrixView } from "@/components/workspace/TaskMatrixView";
import { TaskRoadmapView } from "@/components/workspace/TaskRoadmapView";
import { useDecisions } from "@/hooks/useDecisions";
import { useProject } from "@/hooks/useProject";
import { useTasks } from "@/hooks/useTasks";

/** Views that can be narrowed to one team member */
const FILTERABLE: ProjectView[] = ["board", "focus", "matrix", "roadmap"];

export default function ProjectDetailPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params?.projectId ?? "";  const [view, setView] = useState<ProjectView>("board");
  const [assignee, setAssignee] = useState<string | null>(null);
  const [decisionsOpen, setDecisionsOpen] = useState(false);

  const { data: project, isLoading: projectLoading } = useProject(projectId);
  const { data: decisions } = useDecisions(projectId);
  const { data: tasks, isLoading: tasksLoading, isError: tasksError } = useTasks(projectId);

  const allTasks = useMemo(() => tasks ?? [], [tasks]);
  const filteredTasks = useMemo(
    () => (assignee ? allTasks.filter((t) => t.assignee?._id === assignee) : allTasks),
    [allTasks, assignee]
  );

  const assigneeName = project?.members.find((m) => m._id === assignee)?.name;
  // Clicking an avatar on a card narrows the board to that person; clicking it again clears
  const toggleAssignee = (id: string) => setAssignee((current) => (current === id ? null : id));

  const openCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const t of allTasks) {
      if (t.status !== "done" && t.assignee) counts[t.assignee._id] = (counts[t.assignee._id] ?? 0) + 1;
    }
    return counts;
  }, [allTasks]);

  if (projectLoading) return <LoadingSpinner />;
  if (!project) return <div className="text-red-500">Failed to load project.</div>;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <ProjectHeader
        project={project}
        decisionCount={decisions?.length ?? 0}
        decisionsOpen={decisionsOpen}
        onToggleDecisions={() => setDecisionsOpen((v) => !v)}
      />

      <ProjectPulseBar tasks={allTasks} loading={tasksLoading} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <ProjectViewSwitcher value={view} onChange={setView} />
        {FILTERABLE.includes(view) && (
          <AssigneeFilter members={project.members} value={assignee} onChange={setAssignee} counts={openCounts} />
        )}
      </div>

      {tasksLoading ? (
        <LoadingSpinner />
      ) : tasksError ? (
        <div className="text-red-500">Failed to load tasks.</div>
      ) : (
        <>
          {view === "board" && (
            <>
              {assignee && assigneeName && (
                <p className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
                  Showing tasks assigned to <span className="font-medium text-foreground">{assigneeName}</span>
                  <button
                    type="button"
                    onClick={() => setAssignee(null)}
                    className="rounded-md px-1.5 py-0.5 text-xs font-medium text-foreground underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    Clear
                  </button>
                </p>
              )}
              <KanbanBoard
                projectId={project._id}
                tasks={filteredTasks}
                activeAssigneeId={assignee}
                onFilterAssignee={toggleAssignee}
              />
            </>
          )}          {view === "focus" && <TaskFocusView projectId={project._id} tasks={filteredTasks} />}
          {view === "matrix" && <TaskMatrixView projectId={project._id} tasks={filteredTasks} />}
          {view === "roadmap" && <TaskRoadmapView projectId={project._id} tasks={filteredTasks} />}
          {view === "list" && <TaskListView projectId={project._id} tasks={allTasks} />}
          {view === "timeline" && <TaskTimelineView projectId={project._id} tasks={allTasks} />}
          {view === "calendar" && <TaskCalendarView projectId={project._id} tasks={allTasks} />}
        </>
      )}

      <DecisionsDrawer projectId={project._id} open={decisionsOpen} onOpenChange={setDecisionsOpen} />
    </div>
  );
}