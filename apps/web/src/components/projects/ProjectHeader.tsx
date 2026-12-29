"use client";

import { Scale, Users } from "lucide-react";
import Link from "next/link";

import { CreateTaskDialog } from "@/components/tasks/CreateTaskDialog";
import { cn } from "@/lib/utils";
import type { Project } from "@/types/project";
import { PinnedLinks } from "./PinnedLinks";

interface ProjectHeaderProps {
  project: Project;
  decisionCount: number;
  decisionsOpen: boolean;
  onToggleDecisions: () => void;
}

/** Title, key, description and actions on the first row. Pinned links below. */
export function ProjectHeader({ project, decisionCount, decisionsOpen, onToggleDecisions }: ProjectHeaderProps) {
  return (
    <header className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="size-4 shrink-0 rounded-full" style={{ backgroundColor: project.color }} />
            <h1 className="truncate text-3xl font-bold">{project.name}</h1>
            <span className="rounded bg-muted px-2 py-1 font-mono text-sm text-muted-foreground">{project.key}</span>
          </div>
          {project.description && <p className="mt-1 text-muted-foreground">{project.description}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onToggleDecisions}
            aria-expanded={decisionsOpen}
            aria-controls="decisions-drawer"
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-4xl border px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
              decisionsOpen ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:bg-muted"
            )}
          >
            <Scale className="size-4" aria-hidden />
            Decisions
            <span
              className={cn(
                "rounded-full px-1.5 text-xs tabular-nums",
                decisionsOpen ? "bg-background/20" : "bg-muted text-muted-foreground"
              )}
            >
              {decisionCount}
            </span>
          </button>
          <Link
            href={`/projects/${project._id}/members`}
            className="inline-flex h-9 items-center gap-1.5 rounded-4xl border border-border bg-background px-3 text-sm font-medium hover:bg-muted"
          >
            <Users className="size-4" /> Members ({project.members.length})
          </Link>
          <CreateTaskDialog projectId={project._id} />
        </div>
      </div>

      <PinnedLinks project={project} />
    </header>
  );
}