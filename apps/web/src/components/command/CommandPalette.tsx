"use client";

import {
  ArrowRightLeft,
  Bell,
  Check,
  ChevronRight,
  CornerDownLeft,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  Plus,
  Search,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { OPEN_PALETTE_EVENT } from "@/components/command/palette-events";
import { useProjects } from "@/hooks/useProjects";
import { tasksKey, useMoveTask, useTasks } from "@/hooks/useTasks";
import { getApiErrorMessage } from "@/lib/api";
import { endPosition, idsFromPath, rankItems } from "@/lib/command-palette";
import { TASK_COLUMNS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { taskService } from "@/services/task.service";
import type { Task, TaskStatus } from "@/types/task";

/** Where the person is inside the palette. Esc or Backspace on an empty box goes one step back. */
type Step =
  | { kind: "root" }
  | { kind: "pick-project-for-task" }
  | { kind: "new-task"; projectId: string; projectName: string }
  | { kind: "pick-task" }
  | { kind: "pick-column"; taskId: string }
  | { kind: "switch-project" };

interface Item {
  id: string;
  label: string;
  hint?: string;
  group?: string;
  icon: LucideIcon;
  /** Extra words that should find this item */
  keywords?: string;
  onSelect: () => void;
}

const PLACEHOLDER: Record<Step["kind"], string> = {
  root: "Type a command or search…",
  "pick-project-for-task": "Which project is the task for?",
  "new-task": "Task title, then press Enter",
  "pick-task": "Which task do you want to move?",
  "pick-column": "Move it to…",
  "switch-project": "Switch to project…",
};

const statusLabel = (s: TaskStatus) => TASK_COLUMNS.find((c) => c.status === s)?.label ?? s;

export function CommandPalette() {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { projectId: routeProjectId, taskId: routeTaskId } = idsFromPath(pathname);

  const { data: projects = [] } = useProjects();
  const { data: tasks = [] } = useTasks(routeProjectId ?? "");
  const moveTask = useMoveTask(routeProjectId ?? "");

  const [open, setOpen] = useState(false);
  const [steps, setSteps] = useState<Step[]>([{ kind: "root" }]);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const step = steps[steps.length - 1];
  const currentProject = projects.find((p) => p._id === routeProjectId);

  const show = useCallback(() => {
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSteps([{ kind: "root" }]);
    setQuery("");
    setActive(0);
    setOpen(true);
  }, []);

  const close = useCallback(() => setOpen(false), []);

  // When the palette closes, hand focus back to whatever had it before
  useEffect(() => {
    if (!open) returnFocus.current?.focus();
  }, [open]);

  // Cmd+K (Mac) or Ctrl+K (everything else), and the button in the top bar
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) close();
        else show();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, show);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, show);
    };
  }, [open, show, close]);

  const goTo = (next: Step) => {
    setSteps((s) => [...s, next]);
    setQuery("");
    setActive(0);
  };
  const back = () => {
    if (steps.length <= 1) return close();
    setSteps((s) => s.slice(0, -1));
    setQuery("");
    setActive(0);
  };

  const createTask = useMutation({
    mutationFn: ({ projectId, title }: { projectId: string; title: string }) =>
      taskService.create(projectId, { title }),
    onSuccess: (task, { projectId }) => {
      queryClient.invalidateQueries({ queryKey: tasksKey(projectId) });
      toast.success(`Created ${task.key}`);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const moveTo = (task: Task, status: TaskStatus) => {
    if (!routeProjectId) return;
    const position = endPosition(tasks, status, task._id);
    // Show it straight away, then save
    queryClient.setQueryData<Task[]>(tasksKey(routeProjectId), (old) =>
      old?.map((t) => (t._id === task._id ? { ...t, status, position } : t))
    );
    moveTask.mutate(
      { taskId: task._id, status, position },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: ["task", task._id] }) }
    );
    toast.success(`Moved ${task.key} to ${statusLabel(status)}`);
    close();
  };

  const projectItems = (onPick: (id: string, name: string) => void): Item[] =>
    projects.map((p) => ({
      id: `project-${p._id}`,
      label: p.name,
      hint: p._id === routeProjectId ? "Current project" : p.key,
      icon: FolderKanban,
      keywords: p.key,
      onSelect: () => onPick(p._id, p.name),
    }));

  const openProject = (id: string) => {
    router.push(`/projects/${id}`);
    close();
  };

  // ---------- What the list shows at each step ----------
  const buildItems = (): Item[] => {
    switch (step.kind) {
      case "root": {
        const actions: Item[] = [
          {
            id: "create-task",
            label: "Create task",
            hint: currentProject ? `in ${currentProject.name}` : "Choose a project",
            group: "Actions",
            icon: Plus,
            keywords: "new add",
            onSelect: () =>
              currentProject
                ? goTo({ kind: "new-task", projectId: currentProject._id, projectName: currentProject.name })
                : goTo({ kind: "pick-project-for-task" }),
          },
        ];
        const movable = routeTaskId ? tasks.find((t) => t._id === routeTaskId) : undefined;
        if (movable) {
          actions.push({
            id: "move-this",
            label: `Move ${movable.key} to another column`,
            hint: statusLabel(movable.status),
            group: "Actions",
            icon: ArrowRightLeft,
            keywords: "status",
            onSelect: () => goTo({ kind: "pick-column", taskId: movable._id }),
          });
        }
        if (routeProjectId) {
          actions.push({
            id: "move-task",
            label: "Move task",
            hint: "Pick a task, then a column",
            group: "Actions",
            icon: ArrowRightLeft,
            keywords: "status column",
            onSelect: () => goTo({ kind: "pick-task" }),
          });
        }
        actions.push({
          id: "switch-project",
          label: "Switch project",
          group: "Actions",
          icon: FolderKanban,
          onSelect: () => goTo({ kind: "switch-project" }),
        });

        const pages: Item[] = [
          { id: "go-dashboard", label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },          { id: "go-my-tasks", label: "My tasks", path: "/my-tasks", icon: ListChecks },
          { id: "go-notifications", label: "Notifications", path: "/notifications", icon: Bell },
          { id: "go-settings", label: "Settings", path: "/settings", icon: Settings },
        ].map(({ path, ...rest }) => ({
          ...rest,
          group: "Go to",
          onSelect: () => {
            router.push(path);
            close();
          },
        }));

        // Projects are listed only once something is typed, so the empty palette stays short
        const projectsFound = query.trim()
          ? projectItems((id) => openProject(id)).map((i) => ({ ...i, group: "Projects" }))
          : [];
        return [...actions, ...pages, ...projectsFound];
      }

      case "pick-project-for-task":
        return projectItems((id, name) => goTo({ kind: "new-task", projectId: id, projectName: name }));

      case "switch-project":
        return projectItems((id) => openProject(id));

      case "pick-task":
        return tasks.map((t) => ({
          id: `task-${t._id}`,
          label: `${t.key}  ${t.title}`,
          hint: statusLabel(t.status),
          icon: ListChecks,
          onSelect: () => goTo({ kind: "pick-column", taskId: t._id }),
        }));

      case "pick-column": {
        const task = tasks.find((t) => t._id === step.taskId);
        if (!task) return [];
        return TASK_COLUMNS.filter((c) => c.status !== task.status).map((c) => ({
          id: `column-${c.status}`,
          label: c.label,
          icon: ArrowRightLeft,
          onSelect: () => moveTo(task, c.status),
        }));
      }

      case "new-task": {
        const title = query.trim();
        if (title.length < 2) return [];
        return [
          {
            id: "confirm-create",
            label: `Create “${title}”`,
            hint: `in ${step.projectName}`,
            icon: Check,
            onSelect: () => {
              createTask.mutate({ projectId: step.projectId, title });
              close();
            },
          },
        ];
      }
    }
  };

  const all = open ? buildItems() : [];
  // The new-task step is a text box, not a search
  const items = step.kind === "new-task" ? all : rankItems(all, query, (i) => `${i.label} ${i.hint ?? ""} ${i.keywords ?? ""}`);
  const index = Math.min(active, Math.max(items.length - 1, 0));
  const activeId = items[index] ? `cmd-option-${items[index].id}` : undefined;

  // Keep the highlighted row in view when arrowing through a long list
  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (items.length) setActive((index + 1) % items.length);
        break;
      case "ArrowUp":
        e.preventDefault();
        if (items.length) setActive((index - 1 + items.length) % items.length);
        break;
      case "Enter":
        e.preventDefault();
        items[index]?.onSelect();
        break;
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        back();
        break;
      case "Backspace":
        if (query === "" && steps.length > 1) {
          e.preventDefault();
          back();
        }
        break;
      case "Tab":
        // Everything is reachable with the arrow keys, so keep focus in the box
        e.preventDefault();
        break;
    }
  };

  if (!open) return null;

  const crumbs = steps.slice(1).map((s) => {
    switch (s.kind) {
      case "new-task":
        return `New task in ${s.projectName}`;
      case "pick-project-for-task":
        return "Create task";
      case "pick-task":
        return "Move task";
      case "pick-column": {
        const t = tasks.find((x) => x._id === s.taskId);
        return t ? `Move ${t.key}` : "Move task";
      }
      case "switch-project":
        return "Switch project";
      default:
        return "";
    }
  });

  const emptyMessage =
    step.kind === "new-task"
      ? "Type a title (at least 2 characters), then press Enter."
      : step.kind === "pick-task" && tasks.length === 0
        ? "This project has no tasks yet."
        : `Nothing matches “${query}”.`;

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[12vh]">
      <div aria-hidden onClick={close} className="pf-fade absolute inset-0 bg-foreground/20 backdrop-blur-[2px]" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onKeyDown={onKeyDown}
        className="pf-pop relative flex max-h-[min(30rem,70vh)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-2xl"
      >
        <div className="flex items-center gap-2 border-b border-border px-4">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          {crumbs.map((c, i) => (
            <span key={i} className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
              <span className="max-w-40 truncate rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium text-foreground">{c}</span>
              <ChevronRight className="size-3.5" aria-hidden />
            </span>
          ))}
          <input
            ref={inputRef}
            autoFocus
            role="combobox"
            aria-expanded
            aria-controls="cmd-listbox"
            aria-activedescendant={activeId}
            aria-label="Command"
            autoComplete="off"
            spellCheck={false}
            maxLength={step.kind === "new-task" ? 200 : 80}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            placeholder={PLACEHOLDER[step.kind]}
            className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>

        <ul id="cmd-listbox" role="listbox" aria-label="Results" className="flex-1 overflow-y-auto p-1.5">
          {items.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted-foreground">{emptyMessage}</li>}
          {items.map((item, i) => {
            const Icon = item.icon;
            const showGroup = item.group && item.group !== items[i - 1]?.group;
            return (
              <li key={item.id} role="presentation">
                {showGroup && <p className="px-3 pb-1 pt-2.5 text-xs font-medium text-muted-foreground">{item.group}</p>}
                <div
                  id={`cmd-option-${item.id}`}
                  role="option"
                  aria-selected={i === index}
                  onMouseMove={() => i !== index && setActive(i)}
                  onClick={item.onSelect}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm",
                    i === index ? "bg-muted text-foreground" : "text-foreground/80"
                  )}
                >
                  <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="min-w-0 flex-1 truncate whitespace-pre">{item.label}</span>
                  {item.hint && <span className="shrink-0 truncate text-xs text-muted-foreground">{item.hint}</span>}
                  {i === index && <CornerDownLeft className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />}
                </div>
              </li>
            );
          })}
        </ul>

        <div className="hidden items-center gap-4 border-t border-border bg-muted/40 px-4 py-2 text-xs text-muted-foreground sm:flex">
          <span className="inline-flex items-center gap-1.5"><Kbd>↑</Kbd><Kbd>↓</Kbd> move</span>
          <span className="inline-flex items-center gap-1.5"><Kbd>↵</Kbd> select</span>
          <span className="inline-flex items-center gap-1.5"><Kbd>esc</Kbd> {steps.length > 1 ? "back" : "close"}</span>
        </div>
      </div>
    </div>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-grid min-w-5 place-items-center rounded border border-border bg-card px-1 font-sans text-[11px] leading-5">
      {children}
    </kbd>
  );
}