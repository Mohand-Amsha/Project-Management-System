"use client";

import { Check, PanelRightClose, Plus, Scale, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

import { PersonBubble } from "@/components/shared/PersonBubble";
import { useAuth } from "@/context/AuthContext";
import { useCreateDecision, useDecisions, useDeleteDecision } from "@/hooks/useDecisions";
import { decidedAtFromDate, formatDecisionDate, localDateString } from "@/lib/decisions";
import { cn } from "@/lib/utils";
import type { Decision } from "@/types/decision";

const TITLE_MAX = 140;
const WHY_MAX = 1000;

function LogDecisionForm({ projectId, onDone }: { projectId: string; onDone: () => void }) {
  const create = useCreateDecision(projectId);
  const [title, setTitle] = useState("");
  const [why, setWhy] = useState("");
  const [date, setDate] = useState(() => localDateString());
  const [touched, setTouched] = useState(false);

  const titleOk = title.trim().length >= 3;
  const whyOk = why.trim().length >= 1;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!titleOk || !whyOk || !date) return;
    create.mutate(
      { title: title.trim(), rationale: why.trim(), decidedAt: decidedAtFromDate(date) },
      { onSuccess: onDone }
    );
  };

  const field =
    "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:border-foreground/50 aria-[invalid=true]:border-destructive";

  return (
    <form onSubmit={submit} noValidate className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <div>
        <label htmlFor="decision-title" className="mb-1 block text-xs font-medium text-muted-foreground">
          Decision
        </label>
        <input
          id="decision-title"
          autoFocus
          value={title}
          maxLength={TITLE_MAX}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Use Postgres for billing"
          aria-invalid={touched && !titleOk ? true : undefined}
          className={field}
        />
        {touched && !titleOk && <p role="alert" className="mt-1 text-xs text-destructive">Use at least 3 characters.</p>}
      </div>
      <div>
        <label htmlFor="decision-why" className="mb-1 block text-xs font-medium text-muted-foreground">
          Why
        </label>
        <textarea
          id="decision-why"
          value={why}
          maxLength={WHY_MAX}
          rows={3}
          onChange={(e) => setWhy(e.target.value)}
          placeholder="The short reason, so nobody has to ask again."
          aria-invalid={touched && !whyOk ? true : undefined}
          className={cn(field, "resize-none")}
        />
        <div className="mt-1 flex justify-between text-xs">
          {touched && !whyOk ? <p role="alert" className="text-destructive">Add a short reason.</p> : <span />}
          <span className="tabular-nums text-muted-foreground">{why.length}/{WHY_MAX}</span>
        </div>
      </div>
      <div>
        <label htmlFor="decision-date" className="mb-1 block text-xs font-medium text-muted-foreground">
          Decided on
        </label>
        <input
          id="decision-date"
          type="date"
          value={date}
          max={localDateString()}
          onChange={(e) => setDate(e.target.value)}
          className={cn(field, "w-auto")}
        />
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onDone} className="h-9 rounded-xl px-3 text-sm text-muted-foreground hover:text-foreground">
          Cancel
        </button>
        <button
          type="submit"
          disabled={create.isPending}
          className="h-9 rounded-xl bg-foreground px-4 text-sm font-medium text-background transition-transform active:scale-95 disabled:opacity-60"
        >
          {create.isPending ? "Saving…" : "Log decision"}
        </button>
      </div>
    </form>
  );
}

function DecisionCard({ decision, projectId, canDelete }: { decision: Decision; projectId: string; canDelete: boolean }) {
  const remove = useDeleteDecision(projectId);
  const [confirming, setConfirming] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const long = decision.rationale.length > 180;

  return (
    <article className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <time dateTime={decision.decidedAt}>{formatDecisionDate(decision.decidedAt)}</time>
        {canDelete &&
          (confirming ? (
            <span className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => remove.mutate(decision._id)}
                disabled={remove.isPending}
                className="font-medium text-destructive hover:underline"
              >
                Delete
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="hover:text-foreground">
                Keep
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              aria-label={`Delete decision: ${decision.title}`}
              className="grid size-6 place-items-center rounded-md hover:bg-muted hover:text-foreground"
            >
              <Trash2 className="size-3.5" aria-hidden />
            </button>
          ))}
      </div>
      <h3 className="mt-1.5 text-sm font-semibold leading-snug">{decision.title}</h3>
      <p className={cn("mt-1 whitespace-pre-line text-sm text-muted-foreground", long && !expanded && "line-clamp-3")}>
        {decision.rationale}
      </p>
      {long && (
        <button type="button" onClick={() => setExpanded((v) => !v)} className="mt-1 text-xs font-medium text-foreground hover:underline">
          {expanded ? "Show less" : "Read more"}
        </button>
      )}
      <footer className="mt-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-muted py-0.5 pl-0.5 pr-2.5 text-xs">
          <PersonBubble name={decision.author.name} avatar={decision.author.avatar} className="size-5 text-[9px]" />
          {decision.author.name}
        </span>
      </footer>
    </article>
  );
}

interface DecisionsDrawerProps {
  projectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Right-hand drawer with the project's decisions. Slides with transform only. */
export function DecisionsDrawer({ projectId, open, onOpenChange }: DecisionsDrawerProps) {
  const { user } = useAuth();
  const { data: decisions = [], isLoading, isError } = useDecisions(projectId);
  const [logging, setLogging] = useState(false);

  // Esc collapses the drawer
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onOpenChange(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  return (
    <>
      {/* Small screens: tap outside to close */}
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        onClick={() => onOpenChange(false)}
        className={cn(
          "fixed inset-0 z-30 bg-black/20 transition-opacity duration-200 lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      />

      {/* Collapsed handle on the right edge */}
      <button
        type="button"
        onClick={() => onOpenChange(true)}
        aria-label={`Open decisions log (${decisions.length})`}
        tabIndex={open ? -1 : 0}
        className={cn(
          "fixed right-0 top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-1.5 rounded-l-xl border border-r-0 border-border bg-card px-2 py-3 text-muted-foreground transition-[transform,opacity] duration-200 hover:text-foreground",
          open ? "pointer-events-none translate-x-full opacity-0" : "translate-x-0 opacity-100"
        )}
      >
        <Scale className="size-4" aria-hidden />
        <span className="text-xs font-medium tabular-nums">{decisions.length}</span>
      </button>

      <aside
        id="decisions-drawer"
        aria-label="Decisions log"
        inert={!open}
        className={cn(
          "fixed inset-y-0 right-0 z-40 flex w-full max-w-sm flex-col border-l border-border bg-muted/40 backdrop-blur-sm transition-transform duration-250 ease-out",
          open ? "translate-x-0 shadow-2xl" : "translate-x-full shadow-none"
        )}
      >
        <header className="flex items-center justify-between gap-2 border-b border-border bg-background px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold">Decisions log</h2>
            <p className="text-xs text-muted-foreground">Key decisions, kept apart from task comments</p>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Collapse decisions log"
            className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <PanelRightClose className="size-4" aria-hidden />
          </button>
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {logging ? (
            <LogDecisionForm projectId={projectId} onDone={() => setLogging(false)} />
          ) : (
            <button
              type="button"
              onClick={() => setLogging(true)}
              className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-foreground text-sm font-medium text-background transition-transform active:scale-[.98]"
            >
              <Plus className="size-4" aria-hidden /> Log decision
            </button>
          )}

          {isLoading && <p className="py-6 text-center text-sm text-muted-foreground">Loading…</p>}
          {isError && <p className="py-6 text-center text-sm text-destructive">Could not load decisions.</p>}
          {!isLoading && !isError && decisions.length === 0 && !logging && (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-10 text-center">
              <Check className="size-6 text-muted-foreground" aria-hidden />
              <p className="text-sm font-medium">No decisions yet</p>
              <p className="max-w-[16rem] text-sm text-muted-foreground">
                Write down the big choices and why you made them, so they don&apos;t get buried in comments.
              </p>
            </div>
          )}

          {decisions.map((d) => (
            <DecisionCard
              key={d._id}
              decision={d}
              projectId={projectId}
              canDelete={!!user && (d.author._id === user._id || user.role === "admin")}
            />
          ))}
        </div>
      </aside>
    </>
  );
}