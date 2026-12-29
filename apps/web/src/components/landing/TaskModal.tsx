"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { MessageSquare, Send, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { COLUMNS, PRIORITY_STYLES, type ColumnId, type DemoComment, type DemoTask } from "./landing-data";

interface Props {
  task: DemoTask;
  comments: DemoComment[];
  onClose: () => void;
  onMove: (id: string, column: ColumnId) => void;
  onComment: (id: string, text: string) => void;
}

/** Quick look at a task: priority, who owns it, its comments, and buttons to move it. */
export function TaskModal({ task, comments, onClose, onMove, onComment }: Props) {
  const [draft, setDraft] = useState("");
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onComment(task.id, text);
    setDraft("");
  };

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex items-end justify-center p-3 sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />

      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={`${task.key}: ${task.title}`}
        className="glass relative z-10 w-full max-w-md overflow-hidden rounded-2xl bg-popover/95 shadow-2xl"
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ type: "spring", stiffness: 380, damping: 32 }}
      >
        <div className="flex items-start justify-between gap-3 border-b p-4">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">{task.key}</p>
            <h3 className="mt-0.5 text-base font-semibold leading-snug">{task.title}</h3>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={cn("rounded px-2 py-1 font-medium", PRIORITY_STYLES[task.priority])}>
              {task.priority} priority
            </span>
            <span className="flex items-center gap-1.5 rounded bg-muted px-2 py-1 font-medium">
              <span
                className={cn(
                  "flex h-4 w-4 items-center justify-center rounded-full text-[8px] font-semibold text-white",
                  task.assignee.color
                )}
              >
                {task.assignee.initials}
              </span>
              {task.assignee.name}
            </span>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">Move to</p>
            <div className="flex flex-wrap gap-1.5">
              {COLUMNS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onMove(task.id, c.id)}
                  aria-pressed={task.status === c.id}
                  className={cn(
                    "flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    task.status === c.id
                      ? "border-violet-400/60 bg-violet-500/15 text-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <span className={cn("h-2 w-2 rounded-full", c.dot)} />
                  {c.title}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <MessageSquare className="h-3.5 w-3.5" /> Comments ({comments.length})
            </p>
            {comments.length === 0 ? (
              <p className="rounded-md bg-muted/60 px-3 py-4 text-center text-xs text-muted-foreground">
                No comments yet. Start the conversation.
              </p>
            ) : (
              <ul className="max-h-40 space-y-2 overflow-y-auto pr-1">
                {comments.map((c, i) => (
                  <li key={i} className="rounded-md bg-muted/60 px-3 py-2 text-xs">
                    <p className="flex items-baseline justify-between gap-2">
                      <span className="font-medium">{c.author}</span>
                      <span className="text-[10px] text-muted-foreground">{c.time}</span>
                    </p>
                    <p className="mt-0.5 text-muted-foreground">{c.text}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <form onSubmit={submit} className="flex items-center gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write a comment"
              aria-label="Write a comment"
              maxLength={140}
              className="h-9 min-w-0 flex-1 rounded-md border bg-background/60 px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Send comment"
              className="flex h-9 w-9 items-center justify-center rounded-md bg-violet-600 text-white transition-opacity hover:bg-violet-500 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </motion.div>
    </motion.div>
  );
}