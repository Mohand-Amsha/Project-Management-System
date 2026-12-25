import { cn } from "@/lib/utils";

// A static picture of the board, drawn with plain HTML so it needs no data and no images.
const COLUMNS = [
  {
    title: "To do",
    dot: "bg-slate-400",
    cards: [
      { key: "WEB-12", title: "Design the pricing page", tag: "Medium", tagStyle: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300" },
      { key: "WEB-14", title: "Write onboarding emails", tag: "Low", tagStyle: "bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300" },
    ],
  },
  {
    title: "In progress",
    dot: "bg-blue-500",
    cards: [
      { key: "WEB-9", title: "Real-time notifications", tag: "High", tagStyle: "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300" },
      { key: "WEB-11", title: "File attachments", tag: "Medium", tagStyle: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300" },
    ],
  },
  {
    title: "Done",
    dot: "bg-emerald-500",
    cards: [
      { key: "WEB-3", title: "Kanban board", tag: "High", tagStyle: "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300" },
    ],
  },
];

export function BoardPreview({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("rounded-xl border bg-card p-3 shadow-xl shadow-indigo-500/5 sm:p-4", className)}
    >
      <div className="mb-3 flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
        <span className="ml-3 text-xs text-muted-foreground">Website redesign</span>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {COLUMNS.map((col) => (
          <div key={col.title} className="rounded-lg bg-muted/60 p-2">
            <div className="mb-2 flex items-center gap-1.5 px-1 text-[11px] font-medium text-muted-foreground sm:text-xs">
              <span className={cn("h-2 w-2 rounded-full", col.dot)} />
              {col.title}
            </div>
            <div className="space-y-2">
              {col.cards.map((c) => (
                <div key={c.key} className="rounded-md border bg-card p-2 shadow-sm">
                  <p className="text-[10px] text-muted-foreground sm:text-[11px]">{c.key}</p>
                  <p className="mt-0.5 text-[11px] font-medium leading-snug sm:text-xs">{c.title}</p>
                  <span className={cn("mt-1.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-medium", c.tagStyle)}>
                    {c.tag}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}