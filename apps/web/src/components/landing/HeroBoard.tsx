"use client";

import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { CalendarRange, KanbanSquare } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  COLUMNS,
  INITIAL_TASKS,
  PRIORITY_STYLES,
  type ColumnId,
  type DemoComment,
  type DemoTask,
} from "./landing-data";
import { TaskModal } from "./TaskModal";

type View = "board" | "timeline";

const noopSubscribe = () => () => {};
const subscribeCoarse = (cb: () => void) => {
  const mq = window.matchMedia("(pointer: coarse)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** Which column is under this point of the page (null when the pointer is outside every column) */
const columnAt = (point: { x: number; y: number }): ColumnId | null => {
  const elements = document.elementsFromPoint(point.x - window.scrollX, point.y - window.scrollY);
  for (const el of elements) {
    const id = (el as HTMLElement).dataset?.column;
    if (id) return id as ColumnId;
  }
  return null;
};

const columnTitle = (id: ColumnId) => COLUMNS.find((c) => c.id === id)!.title;

export function HeroBoard({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  // Phones and tablets scroll the page with a finger, so there a tap opens the preview instead of dragging
  const coarse = useSyncExternalStore(subscribeCoarse, () => window.matchMedia("(pointer: coarse)").matches, () => false);

  const [tasks, setTasks] = useState<DemoTask[]>(INITIAL_TASKS);
  const [view, setView] = useState<View>("board");
  const [overColumn, setOverColumn] = useState<ColumnId | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);
  const [extraComments, setExtraComments] = useState<Record<string, DemoComment[]>>({});
  const toastId = useRef(0);

  const pushToast = useCallback((text: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, text }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  }, []);

  const moveTask = (id: string, column: ColumnId) => {
    const task = tasks.find((t) => t.id === id);
    if (!task || task.status === column) return;
    setTasks((all) => all.map((t) => (t.id === id ? { ...t, status: column } : t)));
    pushToast(`${task.key} moved to ${columnTitle(column)}`);
  };

  const addComment = (id: string, text: string) =>
    setExtraComments((all) => ({
      ...all,
      [id]: [...(all[id] ?? []), { author: "You", text, time: "Just now" }],
    }));

  const closeModal = useCallback(() => setOpenId(null), []);
  const openTask = tasks.find((t) => t.id === openId);

  return (
    <div className={cn("relative", className)}>
      <div className="glass overflow-hidden rounded-2xl p-3 shadow-2xl shadow-violet-950/20 sm:p-4">
        {/* Window bar with the view switch */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            <span className="ml-3 text-xs text-muted-foreground">Website redesign</span>
          </div>

          <div role="tablist" aria-label="Choose a view" className="relative flex rounded-lg bg-muted/70 p-0.5 text-xs font-medium">
            {(
              [
                { id: "board", label: "Kanban Board", icon: KanbanSquare },
                { id: "timeline", label: "Timeline View", icon: CalendarRange },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={view === id}
                onClick={() => setView(id)}
                className={cn(
                  "relative flex items-center gap-1.5 rounded-md px-2.5 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                  view === id ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {view === id && (
                  <motion.span
                    layoutId="pf-view-pill"
                    className="absolute inset-0 rounded-md bg-background shadow-sm"
                    transition={{ type: "spring", stiffness: 400, damping: 34 }}
                  />
                )}
                <Icon className="relative h-3.5 w-3.5" />
                <span className="relative">{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-[19rem] sm:min-h-[20rem]">
          <LayoutGroup id="pf-hero">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={view}
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {view === "board" ? (
                  <KanbanView
                    tasks={tasks}
                    overColumn={overColumn}
                    draggable={!coarse}
                    onOver={setOverColumn}
                    onMove={moveTask}
                    onOpen={setOpenId}
                  />
                ) : (
                  <TimelineView tasks={tasks} onOpen={setOpenId} />
                )}
              </motion.div>
            </AnimatePresence>
          </LayoutGroup>
        </div>

        <p className="mt-3 text-center text-[11px] text-muted-foreground">
          {view === "board"
            ? coarse
              ? "Tap a card to open it and move it."
              : "Drag a card to another column, or click it to open."
            : "Bars change colour as cards move. Click a bar to open the task."}
        </p>
      </div>

      {/* Live toasts */}
      <div aria-live="polite" className="pointer-events-none absolute -bottom-5 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2">
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={reduce ? false : { opacity: 0, y: 14, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              className="glass flex items-center gap-2 rounded-full bg-popover/90 px-3.5 py-1.5 text-xs font-medium shadow-lg"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {openTask && (
              <TaskModal
                key={openTask.id}
                task={openTask}
                comments={[...openTask.comments, ...(extraComments[openTask.id] ?? [])]}
                onClose={closeModal}
                onMove={moveTask}
                onComment={addComment}
              />
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}

/* ---------------------------------- Board ---------------------------------- */

function KanbanView({
  tasks,
  overColumn,
  draggable,
  onOver,
  onMove,
  onOpen,
}: {
  tasks: DemoTask[];
  overColumn: ColumnId | null;
  draggable: boolean;
  onOver: (c: ColumnId | null) => void;
  onMove: (id: string, c: ColumnId) => void;
  onOpen: (id: string) => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      {COLUMNS.map((col) => {
        const cards = tasks.filter((t) => t.status === col.id);
        return (
          <div
            key={col.id}
            data-column={col.id}
            className={cn(
              "min-h-[16rem] rounded-xl bg-muted/50 p-1.5 ring-1 ring-transparent transition-[background-color,box-shadow] sm:p-2",
              overColumn === col.id && "bg-violet-500/15 ring-violet-400/60"
            )}
          >
            <div className="mb-2 flex items-center gap-1.5 px-1 text-[11px] font-medium text-muted-foreground sm:text-xs">
              <span className={cn("h-2 w-2 rounded-full", col.dot)} />
              {col.title}
              <span className="ml-auto tabular-nums">{cards.length}</span>
            </div>
            <div className="space-y-2">
              {cards.map((task) => (
                <BoardCard
                  key={task.id}
                  task={task}
                  draggable={draggable}
                  onOver={onOver}
                  onMove={onMove}
                  onOpen={onOpen}
                />
              ))}
              {cards.length === 0 && (
                <p className="rounded-lg border border-dashed px-2 py-6 text-center text-[11px] text-muted-foreground">
                  Drop a card here
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function BoardCard({
  task,
  draggable,
  onOver,
  onMove,
  onOpen,
}: {
  task: DemoTask;
  draggable: boolean;
  onOver: (c: ColumnId | null) => void;
  onMove: (id: string, c: ColumnId) => void;
  onOpen: (id: string) => void;
}) {
  return (
    <motion.div
      layoutId={task.id}
      role="button"
      tabIndex={0}
      aria-label={`${task.key}: ${task.title}. ${task.priority} priority. Press Enter to open.`}
      drag={draggable}
      dragSnapToOrigin
      dragMomentum={false}
      dragElastic={0.18}
      whileDrag={{ scale: 1.05, rotate: 2, zIndex: 50, boxShadow: "0 18px 36px -12px rgba(124,58,237,0.45)" }}
      whileHover={draggable ? { y: -2 } : undefined}
      onDrag={(_, info) => onOver(columnAt(info.point))}
      onDragEnd={(_, info) => {
        const target = columnAt(info.point);
        onOver(null);
        if (target) onMove(task.id, target);
      }}
      onTap={() => onOpen(task.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(task.id);
        }
      }}
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
      className={cn(
        "relative select-none rounded-lg border bg-card p-2 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
        draggable ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"
      )}
    >
      <p className="text-[10px] text-muted-foreground sm:text-[11px]">{task.key}</p>
      <p className="mt-0.5 text-[11px] font-medium leading-snug sm:text-xs">{task.title}</p>
      <div className="mt-1.5 flex items-center justify-between">
        <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-medium", PRIORITY_STYLES[task.priority])}>
          {task.priority}
        </span>
        <span
          className={cn(
            "flex h-4 w-4 items-center justify-center rounded-full text-[8px] font-semibold text-white",
            task.assignee.color
          )}
          aria-hidden="true"
        >
          {task.assignee.initials}
        </span>
      </div>
    </motion.div>
  );
}

/* -------------------------------- Timeline --------------------------------- */

const DAYS = 14;
const TODAY = 5;

function TimelineView({ tasks, onOpen }: { tasks: DemoTask[]; onOpen: (id: string) => void }) {
  return (
    <div className="relative rounded-xl bg-muted/50 p-2 sm:p-3">
      {/* Day grid */}
      <div className="pointer-events-none absolute inset-y-2 left-[5.5rem] right-3 hidden sm:left-[7.5rem] sm:block" aria-hidden="true">
        <div className="grid h-full" style={{ gridTemplateColumns: `repeat(${DAYS}, minmax(0, 1fr))` }}>
          {Array.from({ length: DAYS }).map((_, i) => (
            <div key={i} className="border-l border-border/60 first:border-l-0" />
          ))}
        </div>
        <div
          className="absolute inset-y-0 w-px bg-violet-400/80"
          style={{ left: `${((TODAY + 0.5) / DAYS) * 100}%` }}
        />
      </div>

      <ul className="relative space-y-2.5 py-1">
        {tasks.map((task, i) => {
          const col = COLUMNS.find((c) => c.id === task.status)!;
          const left = (task.start / DAYS) * 100;
          const width = ((task.end - task.start + 1) / DAYS) * 100;
          return (
            <li key={task.id} className="flex items-center gap-2 sm:gap-3">
              <span className="w-[4.5rem] shrink-0 truncate text-[10px] text-muted-foreground sm:w-24 sm:text-[11px]">
                {task.key}
              </span>
              <div className="relative h-7 flex-1">
                <motion.button
                  type="button"
                  onClick={() => onOpen(task.id)}
                  aria-label={`${task.key}: ${task.title}, ${col.title}`}
                  title={task.title}
                  initial={{ scaleX: 0, opacity: 0 }}
                  animate={{ scaleX: 1, opacity: 1 }}
                  transition={{ duration: 0.45, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                  style={{ left: `${left}%`, width: `${width}%`, originX: 0 }}
                  className={cn(
                    "absolute top-0 flex h-7 items-center overflow-hidden rounded-md px-2 text-left text-[10px] font-medium text-white shadow-sm transition-colors duration-300 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring sm:text-[11px]",
                    col.bar
                  )}
                >
                  <span className="truncate">{task.title}</span>
                </motion.button>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="relative mt-3 flex items-center gap-3 text-[10px] text-muted-foreground" aria-hidden="true">
        <span className="w-[4.5rem] shrink-0 sm:w-24" />
        <div className="flex flex-1 justify-between">
          <span>Week 1</span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-px bg-violet-400" /> Today
          </span>
          <span>Week 2</span>
        </div>
      </div>
    </div>
  );
}