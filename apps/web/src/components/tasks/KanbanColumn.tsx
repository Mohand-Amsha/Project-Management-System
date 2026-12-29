"use client";

import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "@/lib/utils";
import type { Task, TaskStatus } from "@/types/task";
import { TaskCard } from "./TaskCard";

interface CardHandlers {
  activeAssigneeId?: string | null;
  onFilterAssignee?: (id: string) => void;
}

function SortableTaskCard({ task, onOpen, ...handlers }: { task: Task; onOpen: (task: Task) => void } & CardHandlers) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task._id,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(isDragging && "opacity-40")}
      // A click only fires when the pointer moved less than the drag threshold
      onClick={() => onOpen(task)}
      {...attributes}
      {...listeners}
    >
      <TaskCard task={task} {...handlers} />
    </div>
  );
}

interface KanbanColumnProps {
  status: TaskStatus;
  label: string;
  tasks: Task[];
  onOpenTask: (task: Task) => void;
}

export function KanbanColumn({
  status,
  label,
  tasks,
  onOpenTask,
  activeAssigneeId,
  onFilterAssignee,
}: KanbanColumnProps & CardHandlers) {
  // The column itself is a drop target so cards can be dropped into an empty column
  const { isOver, setNodeRef } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "rounded-2xl border border-border/70 bg-muted/30 p-2.5 flex flex-col gap-2.5 min-h-[500px] transition-colors",
        isOver && "bg-muted/70 border-foreground/30"
      )}
    >
      <div className="flex items-center justify-between px-1.5 pt-1">
        <h3 className="text-[13px] font-semibold tracking-tight">{label}</h3>
        <span className="text-xs tabular-nums text-muted-foreground">{tasks.length}</span>
      </div>

      <SortableContext items={tasks.map((t) => t._id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2 flex-1">
          {tasks.map((task) => (
            <SortableTaskCard
              key={task._id}
              task={task}
              onOpen={onOpenTask}
              activeAssigneeId={activeAssigneeId}
              onFilterAssignee={onFilterAssignee}
            />
          ))}
          {tasks.length === 0 && (
            <div className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
              No tasks
            </div>
          )}
        </div>
      </SortableContext>
    </div>
  );
}