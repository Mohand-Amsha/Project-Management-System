"use client";

import { FileText, GitBranch, Link2, PenTool, Plus, Rocket, X, type LucideIcon } from "lucide-react";
import { useRef, useState } from "react";

import { useAddLink, useRemoveLink } from "@/hooks/useProjectLinks";
import { hostOf, linkKind, normalizeUrl, type LinkKind } from "@/lib/links";
import { cn } from "@/lib/utils";
import type { Project } from "@/types/project";

const MAX_LINKS = 12;

const ICONS: Record<LinkKind, LucideIcon> = {
  design: PenTool,
  repo: GitBranch,
  staging: Rocket,
  docs: FileText,
  generic: Link2,
};

const chip =
  "inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring";

/** Small inline form: paste a link, optionally name it. Enter adds, Esc cancels. */
function AddLinkForm({ projectId, onDone }: { projectId: string; onDone: () => void }) {
  const add = useAddLink(projectId);
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const urlRef = useRef<HTMLInputElement>(null);

  const normalized = normalizeUrl(url);
  const PreviewIcon = ICONS[normalized ? linkKind(normalized, label) : "generic"];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!normalized) {
      setError("Enter a valid web link, like figma.com/file/...");
      urlRef.current?.focus();
      return;
    }
    add.mutate(
      { url: normalized, label: label.trim() || undefined },
      { onSuccess: onDone, onError: () => urlRef.current?.focus() }
    );
  };

  return (
    <form
      onSubmit={submit}
      onKeyDown={(e) => e.key === "Escape" && onDone()}
      className="flex w-full flex-wrap items-start gap-2 rounded-2xl border border-border bg-card p-2 sm:w-auto"
    >
      <div className="flex flex-col gap-1">
        <label className="relative block">
          <span className="sr-only">Link address</span>
          <PreviewIcon aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={urlRef}
            autoFocus
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setError(null);
            }}
            placeholder="Paste a link"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "add-link-error" : undefined}
            className="h-8 w-full min-w-0 rounded-lg border border-border bg-background pl-8 pr-2 text-sm outline-none focus-visible:border-foreground/50 sm:w-64"
          />
        </label>
        {error && (
          <p id="add-link-error" role="alert" className="px-1 text-xs text-destructive">
            {error}
          </p>
        )}
      </div>
      <label>
        <span className="sr-only">Label (optional)</span>
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          maxLength={40}
          placeholder={normalized ? hostOf(normalized) : "Label (optional)"}
          className="h-8 w-36 rounded-lg border border-border bg-background px-2.5 text-sm outline-none focus-visible:border-foreground/50"
        />
      </label>
      <button
        type="submit"
        disabled={add.isPending}
        className="h-8 rounded-lg bg-foreground px-3 text-sm font-medium text-background transition-transform active:scale-95 disabled:opacity-60"
      >
        {add.isPending ? "Pinning…" : "Pin"}
      </button>
      <button
        type="button"
        onClick={onDone}
        className="h-8 rounded-lg px-2 text-sm text-muted-foreground hover:text-foreground"
      >
        Cancel
      </button>
    </form>
  );
}

/** The row of link chips in the project header. */
export function PinnedLinks({ project }: { project: Project }) {
  const remove = useRemoveLink(project._id);
  const [adding, setAdding] = useState(false);
  const links = project.links ?? [];

  return (
    <ul aria-label="Pinned links" className="flex flex-wrap items-center gap-2">
      {links.map((link) => {
        const Icon = ICONS[linkKind(link.url, link.label)];
        return (
          <li key={link._id} className="group/chip relative">
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              title={link.url}
              className={cn(chip, "pr-8 hover:border-foreground/30 hover:bg-muted/60")}
            >
              <Icon aria-hidden className="size-4 text-muted-foreground" />
              <span className="max-w-40 truncate">{link.label}</span>
            </a>
            <button
              type="button"
              aria-label={`Remove link ${link.label}`}
              disabled={remove.isPending}
              onClick={() => remove.mutate(link._id)}
              className={cn(
                "absolute right-1.5 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-opacity hover:bg-foreground/10 hover:text-foreground",
                // Hidden (and not clickable) until the chip is hovered or focused; always there on touch screens
                "pointer-events-none opacity-0 group-hover/chip:pointer-events-auto group-hover/chip:opacity-100 group-focus-within/chip:pointer-events-auto group-focus-within/chip:opacity-100",
                "[@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100"
              )}
            >
              <X className="size-3" aria-hidden />
            </button>
          </li>
        );
      })}

      <li>
        {adding ? (
          <AddLinkForm projectId={project._id} onDone={() => setAdding(false)} />
        ) : links.length < MAX_LINKS ? (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className={cn(chip, "border-dashed text-muted-foreground hover:border-foreground/40 hover:text-foreground active:scale-95")}
          >
            <Plus aria-hidden className="size-4" />
            {links.length === 0 ? "Pin a link (Figma, repo, staging…)" : "Add link"}
          </button>
        ) : null}
      </li>
    </ul>
  );
}