import Link from "next/link";
import { FolderKanban } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/EmptyState";
import type { RecentProject } from "@/types/dashboard";

export function RecentProjects({ projects }: { projects: RecentProject[] }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Recent projects</CardTitle>
        <Link href="/projects" className="text-sm text-primary hover:underline">
          View all
        </Link>
      </CardHeader>
      <CardContent>
        {projects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No projects yet"
            description="Create your first project to start organising tasks."
            action={
              <Link href="/projects" className="text-sm font-medium text-primary hover:underline">
                Go to Projects
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => {
              const percent =
                project.totalTasks > 0
                  ? Math.round((project.doneTasks / project.totalTasks) * 100)
                  : 0;
              return (
                <Link
                  key={project._id}
                  href={`/projects/${project._id}`}
                  className="space-y-3 rounded-lg border p-4 transition-colors hover:border-primary/50"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: project.color }}
                    />
                    <span className="truncate font-medium">{project.name}</span>
                    <span className="ml-auto rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                      {project.key}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-green-500" style={{ width: `${percent}%` }} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {project.totalTasks > 0
                      ? `${project.doneTasks} of ${project.totalTasks} tasks done`
                      : "No tasks yet"}
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}