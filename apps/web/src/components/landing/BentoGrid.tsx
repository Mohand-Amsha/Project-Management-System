"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useInView, useReducedMotion } from "framer-motion";
import { Bell, CalendarRange, FileText, GitBranch, KanbanSquare, MessagesSquare, Users, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/* ------------------------------ Card shell ------------------------------ */

function BentoCard({
  icon: Icon,
  title,
  text,
  className,
  children,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "glass flex flex-col rounded-2xl p-5 transition-colors duration-300 hover:border-violet-400/40 sm:p-6",
        className
      )}
    >
      <div className="relative mb-5 flex min-h-40 flex-1 flex-col justify-center">{children}</div>
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-violet-600 dark:text-violet-300">
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <div>
          <h3 className="font-semibold">{title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{text}</p>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------- Kanban -------------------------------- */

const MINI_COLUMNS = ["To do", "In progress", "Done"];

function KanbanMini() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-60px" });
  const [step, setStep] = useState(0);

  // One card hops from column to column while the card is on screen
  useEffect(() => {
    if (!inView || reduce) return;
    const t = window.setInterval(() => setStep((s) => (s + 1) % 3), 2200);
    return () => window.clearInterval(t);
  }, [inView, reduce]);

  const placeholder = (w: string) => <div className={cn("h-7 rounded-md bg-foreground/10", w)} />;

  return (
    <div ref={ref} aria-hidden="true" className="w-full">
      <LayoutGroup id="bento-kanban">
        <div className="grid grid-cols-3 gap-2">
          {MINI_COLUMNS.map((name, i) => (
            <div key={name} className="space-y-1.5 rounded-lg bg-muted/50 p-2">
              <p className="mb-1 text-[10px] font-medium text-muted-foreground">{name}</p>
              {i === 0 && placeholder("w-full")}
              {i === 1 && placeholder("w-4/5")}
              {i === 2 && placeholder("w-full")}
              {step === i && (
                <motion.div
                  layoutId="bento-hop"
                  transition={{ type: "spring", stiffness: 300, damping: 28 }}
                  className="h-9 rounded-md bg-violet-500 shadow-md shadow-violet-500/30"
                />
              )}
              {i !== 1 && placeholder("w-3/5")}
            </div>
          ))}
        </div>
      </LayoutGroup>
    </div>
  );
}

/* ------------------------------- Timeline ------------------------------- */

function TimelineMini() {
  const bars = [
    { left: "0%", width: "46%", color: "bg-emerald-500" },
    { left: "18%", width: "52%", color: "bg-blue-500" },
    { left: "40%", width: "40%", color: "bg-amber-500" },
    { left: "62%", width: "38%", color: "bg-slate-400 dark:bg-slate-500" },
  ];
  return (
    <div aria-hidden="true" className="space-y-2.5 rounded-lg bg-muted/50 p-3">
      {bars.map((b, i) => (
        <div key={i} className="relative h-4">
          <motion.div
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.6, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }}
            style={{ left: b.left, width: b.width, originX: 0 }}
            className={cn("absolute h-4 rounded", b.color)}
          />
        </div>
      ))}
    </div>
  );
}

/* ----------------------------- Dependencies ----------------------------- */

function DependenciesMini() {
  const [hot, setHot] = useState(false);
  const on = () => setHot(true);
  const off = () => setHot(false);

  return (
    <div className="relative mx-auto w-full max-w-md">
      <svg viewBox="0 0 360 150" className="w-full" role="img" aria-label="Three tasks linked by arrows. Launch starts before Build ends, so its arrow can turn red.">
        <defs>
          <marker id="pf-arrow-v" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0 L8 4 L0 8 z" fill="#8b5cf6" />
          </marker>
          <marker id="pf-arrow-r" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0 L8 4 L0 8 z" fill="#ef4444" />
          </marker>
        </defs>

        {/* Design -> Build */}
        <path d="M130 26 H142 V72 H150" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round" markerEnd="url(#pf-arrow-v)" />
        {/* Build -> Launch (the plan does not fit: Launch starts before Build ends) */}
        <path
          d="M300 72 H318 V118 H256"
          fill="none"
          stroke={hot ? "#ef4444" : "#8b5cf6"}
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={hot ? "6 4" : undefined}
          markerEnd={hot ? "url(#pf-arrow-r)" : "url(#pf-arrow-v)"}
          style={{ transition: "stroke 0.25s" }}
          className={hot ? "motion-safe:animate-pulse" : undefined}
        />

        <rect x="20" y="14" width="110" height="24" rx="6" className="fill-emerald-500" />
        <text x="32" y="30" className="fill-white text-[11px] font-medium">Design</text>

        <rect x="150" y="60" width="150" height="24" rx="6" className="fill-blue-500" />
        <text x="162" y="76" className="fill-white text-[11px] font-medium">Build</text>

        <g
          tabIndex={0}
          role="button"
          aria-label="Launch bar. Hover or focus to see the conflict."
          onPointerEnter={on}
          onPointerLeave={off}
          onFocus={on}
          onBlur={off}
          className="cursor-pointer outline-none"
        >
          <rect x="250" y="106" width="100" height="24" rx="6" fill={hot ? "#ef4444" : "#f59e0b"} style={{ transition: "fill 0.25s" }} />
          <rect x="248" y="104" width="104" height="28" rx="8" fill="none" stroke="#ef4444" strokeWidth="2" opacity={hot ? 1 : 0} style={{ transition: "opacity 0.25s" }} />
          <text x="262" y="122" className="fill-white text-[11px] font-medium">Launch</text>
        </g>
      </svg>

      <div className="mt-1 h-5 text-xs" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          {hot ? (
            <motion.p key="warn" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="font-medium text-red-600 dark:text-red-400">
              Launch starts before Build ends.
            </motion.p>
          ) : (
            <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-muted-foreground">
              Hover the Launch bar.
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ---------------------------- Live notifications ---------------------------- */

const NOTIFICATIONS = ["Sara assigned you WEB-12", "Omar commented on WEB-9", "WEB-3 was completed", "Lina added you to Mobile app"];

function NotificationsMini() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const [count, setCount] = useState(2);

  useEffect(() => {
    if (!inView || reduce) return;
    const t = window.setInterval(() => setCount((c) => c + 1), 2600);
    return () => window.clearInterval(t);
  }, [inView, reduce]);

  // Show the latest three messages, newest on top
  const items = Array.from({ length: 3 }, (_, i) => count - i).filter((n) => n > 0);

  return (
    <div ref={ref} className="relative min-h-44">
      <span className="absolute right-0 top-0 flex h-9 w-9 items-center justify-center rounded-full bg-muted/70" aria-hidden="true">
        <Bell className="h-4 w-4" />
        <span className="absolute right-1.5 top-1.5 flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 motion-safe:animate-ping" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
        </span>
      </span>
      <ul className="space-y-2 pt-10" aria-label="Example notifications">
        <AnimatePresence initial={false} mode="popLayout">
          {items.map((n, i) => (
            <motion.li
              key={n}
              layout
              initial={reduce ? false : { opacity: 0, y: -16, scale: 0.96 }}
              animate={{ opacity: 1 - i * 0.3, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              className="flex items-center gap-2 rounded-lg bg-muted/60 px-3 py-2 text-xs"
            >
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500" aria-hidden="true" />
              {NOTIFICATIONS[(n - 1) % NOTIFICATIONS.length]}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}

/* ------------------------------ Comments & files ------------------------------ */

function CommentsMini() {
  return (
    <div className="space-y-2 text-xs" aria-hidden="true">
      <div className="flex items-start gap-2">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-500 text-[9px] font-semibold text-white">SA</span>
        <p className="rounded-xl rounded-tl-sm bg-muted/70 px-3 py-2">Final copy is in. Can you check the spec?</p>
      </div>
      <div className="flex items-center gap-2 pl-8">
        <span className="flex items-center gap-2 rounded-lg border bg-background/50 px-2.5 py-1.5">
          <FileText className="h-3.5 w-3.5 text-red-500" />
          spec.pdf <span className="text-muted-foreground">2.4 MB</span>
        </span>
      </div>
      <div className="flex items-start justify-end gap-2">
        <p className="rounded-xl rounded-tr-sm bg-violet-500/90 px-3 py-2 text-white">On it.</p>
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-[9px] font-semibold text-white">OM</span>
      </div>
      <div className="flex items-center gap-1 pl-8 text-muted-foreground">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-1.5 w-1.5 rounded-full bg-current motion-safe:animate-bounce" style={{ animationDelay: `${i * 140}ms` }} />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------- Teams & roles ------------------------------- */

const PEOPLE = [
  { name: "Maya", initials: "MA", role: "Admin", color: "bg-violet-500", badge: "bg-violet-500/20 text-violet-700 dark:text-violet-300" },
  { name: "Omar", initials: "OM", role: "PM", color: "bg-emerald-500", badge: "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300" },
  { name: "Lina", initials: "LI", role: "Member", color: "bg-amber-500", badge: "bg-slate-500/20 text-slate-700 dark:text-slate-300" },
  { name: "Yusuf", initials: "YU", role: "Member", color: "bg-sky-500", badge: "bg-slate-500/20 text-slate-700 dark:text-slate-300" },
];

function TeamMini() {
  const [active, setActive] = useState<number | null>(null);
  return (
    <div className="flex h-full min-h-40 items-center justify-center">
      <ul className="flex -space-x-3" aria-label="Team members">
        {PEOPLE.map((p, i) => (
          <li key={p.name} className="relative" style={{ zIndex: active === i ? 10 : PEOPLE.length - i }}>
            <motion.button
              type="button"
              onPointerEnter={() => setActive(i)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              whileHover={{ y: -6, scale: 1.08 }}
              transition={{ type: "spring", stiffness: 400, damping: 22 }}
              aria-label={`${p.name}, ${p.role}`}
              className={cn(
                "flex h-12 w-12 items-center justify-center rounded-full text-sm font-semibold text-white ring-2 ring-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                p.color
              )}
            >
              {p.initials}
            </motion.button>
            <AnimatePresence>
              {active === i && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.15 }}
                  className="glass pointer-events-none absolute -top-16 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1 whitespace-nowrap rounded-lg bg-popover/95 px-3 py-1.5 text-xs shadow-lg"
                >
                  <span className="font-medium">{p.name}</span>
                  <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-medium", p.badge)}>{p.role}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        ))}
        <li className="relative">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground ring-2 ring-card" aria-label="3 more people">
            +3
          </span>
        </li>
      </ul>
    </div>
  );
}

/* --------------------------------- The grid --------------------------------- */

export function BentoGrid() {
  return (
    <div className="grid gap-4 md:grid-cols-6">
      <BentoCard
        className="md:col-span-4"
        icon={KanbanSquare}
        title="Kanban boards"
        text="Drag tasks between To do, In progress, Review and Done. Switch to a sortable list whenever you prefer."
      >
        <KanbanMini />
      </BentoCard>
      <BentoCard
        className="md:col-span-2"
        icon={Bell}
        title="Live notifications"
        text="Get told the moment you are assigned a task or someone comments. No refreshing."
      >
        <NotificationsMini />
      </BentoCard>
      <BentoCard
        className="md:col-span-2"
        icon={CalendarRange}
        title="Timeline view"
        text="Every task on a Gantt-style timeline. Drag a bar to move it, stretch it to change the dates."
      >
        <TimelineMini />
      </BentoCard>
      <BentoCard
        className="md:col-span-4"
        icon={GitBranch}
        title="Task dependencies"
        text="Say which task has to finish first. Arrows turn red when the plan does not fit."
      >
        <DependenciesMini />
      </BentoCard>
      <BentoCard
        className="md:col-span-3"
        icon={MessagesSquare}
        title="Comments and files"
        text="Talk about the work where the work is. Attach images, PDFs and documents to any task."
      >
        <CommentsMini />
      </BentoCard>
      <BentoCard
        className="md:col-span-3"
        icon={Users}
        title="Teams and roles"
        text="Invite people by link and choose what they can do: admin, project manager or member."
      >
        <TeamMini />
      </BentoCard>
    </div>
  );
}