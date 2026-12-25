import Link from "next/link";
import { CheckCircle2, Clock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/EmptyState";
import { PRIORITY_STYLES } from "@/lib/constants";
import { formatDate, isOverdue } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { UpcomingTask } from "@/types/dashboard";

export function UpcomingTasks({ tasks, className }: { tasks: UpcomingTask[]; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-base">Up next</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {tasks.length === 0 ? (
          <div className="px-6 pb-6">
            <EmptyState
              icon={CheckCircle2}
              title="Nothing assigned to you"
              description="Tasks assigned to you will show up here, with the most urgent first."
            />
          </div>
        ) : (
          <ul className="divide-y">
            {tasks.map((task) => {
              const overdue = isOverdue(task.dueDate, task.status);
              return (
                <li key={task._id}>
                  <Link
                    href={`/projects/${task.project._id}/tasks/${task._id}`}
                    className="flex items-center gap-4 px-6 py-3 hover:bg-muted/50"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="truncate text-sm font-medium">{task.title}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-mono">{task.key}</span>
                        <span className="flex items-center gap-1.5">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: task.project.color }}
                          />
                          {task.project.name}
                        </span>
                      </div>
                    </div>

                    <Badge
                      variant="secondary"
                      className={cn("px-1.5 text-[10px]", PRIORITY_STYLES[task.priority])}
                    >
                      {task.priority.toUpperCase()}
                    </Badge>

                    <div
                      className={cn(
                        "flex w-40 shrink-0 items-center justify-end gap-1 whitespace-nowrap text-xs text-muted-foreground",
                        overdue && "font-medium text-red-600"
                      )}
                    >
                      {task.dueDate ? (
                        <>
                          <Clock className="h-3 w-3" />
                          <span>{overdue ? "Overdue " : ""}{formatDate(task.dueDate)}</span>
                        </>
                      ) : (
                        <span>No due date</span>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}