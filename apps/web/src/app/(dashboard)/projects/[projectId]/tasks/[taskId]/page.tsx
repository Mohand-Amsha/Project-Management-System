"use client";

import { useParams } from "next/navigation";
import { CommentInput } from "@/components/comments/CommentInput";
import { CommentList } from "@/components/comments/CommentList";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { TaskDetailPanel } from "@/components/tasks/TaskDetailPanel";
import { useProject } from "@/hooks/useProject";
import { useTask } from "@/hooks/useTask";
import { AttachmentSection } from "@/components/attachments/AttachmentSection";

export default function TaskPage() {
  const { projectId, taskId } = useParams<{ projectId: string; taskId: string }>();
  const { data: task, isLoading, isError } = useTask(taskId);
  const { data: project } = useProject(projectId);

  if (isLoading) return <LoadingSpinner />;
  if (isError || !task) return <p className="text-destructive">Task not found.</p>;

  return (
    <>
      {/* Remount after each save so the form picks up the fresh server values */}
      <TaskDetailPanel
        key={`${task._id}-${task.updatedAt}`}
        task={task}
        members={project?.members ?? []}
      />

      {/* Outside the panel so a half-written comment survives saving the task.
          The width matches the panel's left column (sidebar is 300px + 24px gap). */}
      <section className="mx-auto mt-8 max-w-5xl">
        <div className="space-y-8 lg:w-[calc(100%-324px)]">
          <AttachmentSection taskId={task._id} />
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Comments</h2>
            <CommentInput taskId={task._id} />
            <CommentList taskId={task._id} />
          </div>
        </div>
      </section>
    </>
  );
}