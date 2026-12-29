"use client";

import { Check } from "lucide-react";

import { PersonBubble } from "@/components/shared/PersonBubble";
import { cn } from "@/lib/utils";

export interface FilterMember {
  _id: string;
  name: string;
}

interface AssigneeFilterProps {
  members: FilterMember[];
  /** Selected member id, or null for everyone */
  value: string | null;
  onChange: (id: string | null) => void;
  /** Open tasks per member id, shown in the tooltip */
  counts?: Record<string, number>;
}

/** One row of avatars. Click one to show only that person's tasks; click again (or "All") to clear. */
export function AssigneeFilter({ members, value, onChange, counts }: AssigneeFilterProps) {
  return (
    <div role="group" aria-label="Filter by team member" className="flex items-center gap-2">
      <button
        type="button"
        aria-pressed={value === null}
        onClick={() => onChange(null)}
        className={cn(
          "h-7 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
          value === null
            ? "border-foreground bg-foreground text-background"
            : "border-border bg-card text-muted-foreground hover:text-foreground"
        )}
      >
        Everyone
      </button>
      <div className="flex items-center gap-1">
        {members.map((m) => {
          const active = value === m._id;
          const n = counts?.[m._id];
          return (
            <button
              key={m._id}
              type="button"
              aria-pressed={active}
              aria-label={m.name}
              title={n === undefined ? m.name : `${m.name} · ${n} open`}
              onClick={() => onChange(active ? null : m._id)}
              className={cn(
                "relative rounded-full p-0.5 transition-[transform,opacity] duration-150 active:scale-90 focus-visible:outline-2 focus-visible:outline-ring",
                active ? "ring-2 ring-foreground" : value ? "opacity-45 hover:opacity-100" : "hover:-translate-y-0.5"
              )}
            >
              <PersonBubble name={m.name} />
              {active && (
                <span className="absolute -bottom-0.5 -right-0.5 grid size-3.5 place-items-center rounded-full bg-foreground text-background">
                  <Check className="size-2.5" aria-hidden />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}