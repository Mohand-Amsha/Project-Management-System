import type { Metadata } from "next";
import Link from "next/link";
import {
  Bell,
  CalendarRange,
  GitBranch,
  KanbanSquare,
  MessagesSquare,
  Users,
} from "lucide-react";

import { AuthButtons } from "@/components/landing/AuthButtons";
import { BoardPreview } from "@/components/landing/BoardPreview";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export const metadata: Metadata = {
  title: "ProjectFlow | Plan, track and ship your projects",
  description:
    "ProjectFlow is a project management app for teams: Kanban boards, a Gantt timeline, task dependencies, comments, files and live notifications.",
};

const FEATURES = [
  {
    icon: KanbanSquare,
    title: "Kanban boards",
    text: "Drag tasks between To do, In progress, Review and Done. Switch to a sortable list whenever you prefer.",
  },
  {
    icon: CalendarRange,
    title: "Timeline view",
    text: "See every task on a Gantt-style timeline. Drag a bar to move it, or stretch it to change the dates.",
  },
  {
    icon: GitBranch,
    title: "Task dependencies",
    text: "Say which task has to finish first. Arrows on the timeline turn red when the plan does not fit.",
  },
  {
    icon: Bell,
    title: "Live notifications",
    text: "Get told the moment you are assigned a task or someone comments. No refreshing the page.",
  },
  {
    icon: MessagesSquare,
    title: "Comments and files",
    text: "Talk about the work where the work is. Attach images, PDFs and documents to any task.",
  },
  {
    icon: Users,
    title: "Teams and roles",
    text: "Invite people by link and choose what they can do: admin, project manager or member.",
  },
];

const STEPS = [
  { title: "Create your workspace", text: "Sign up and name your organization. It takes under a minute." },
  { title: "Add a project and tasks", text: "Break the work into tasks, set dates, priorities and who owns each one." },
  { title: "Invite your team", text: "Send an invite link. Everyone sees the same board, updated live." },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* ---------- Top bar ---------- */}
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="text-xl font-bold tracking-tight">
            ProjectFlow
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#how-it-works" className="hover:text-foreground">How it works</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <AuthButtons />
          </div>
        </div>
      </header>

      <main>
        {/* ---------- Hero ---------- */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-gradient-to-b from-indigo-500/10 via-indigo-500/5 to-transparent"
          />
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-2">
            <div>
              <p className="mb-4 inline-flex items-center rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                Project management for modern teams
              </p>
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                Plan the work.{" "}
                <span className="text-indigo-600 dark:text-indigo-400">Ship it together.</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg text-muted-foreground">
                ProjectFlow brings your tasks, deadlines and conversations into one place, with
                boards, a timeline and live updates, so everyone knows what is next.
              </p>
              <div className="mt-8">
                <AuthButtons large />
              </div>
              <p className="mt-3 text-sm text-muted-foreground">Free to start. No credit card.</p>
            </div>

            <BoardPreview className="lg:rotate-1" />
          </div>
        </section>

        {/* ---------- Features ---------- */}
        <section id="features" className="scroll-mt-16 border-t bg-muted/30">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight">Everything a team needs, nothing it does not</h2>
              <p className="mt-3 text-muted-foreground">
                Simple enough to start today, powerful enough to run a real project.
              </p>
            </div>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-xl border bg-card p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-semibold">{title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- How it works ---------- */}
        <section id="how-it-works" className="scroll-mt-16 border-t">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
            <h2 className="text-center text-3xl font-bold tracking-tight">Up and running in three steps</h2>
            <ol className="mt-12 grid gap-8 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold text-white">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-semibold">{s.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- Closing call to action ---------- */}
        <section className="border-t bg-muted/30">
          <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-16 text-center sm:px-6 md:py-20">
            <h2 className="text-3xl font-bold tracking-tight">Ready to get organized?</h2>
            <p className="mt-3 text-muted-foreground">Create your free workspace and add your first project in minutes.</p>
            <div className="mt-8">
              <AuthButtons large />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <span className="font-semibold text-foreground">ProjectFlow</span>
          <span>Built with Next.js, Express and MongoDB.</span>
        </div>
      </footer>
    </div>
  );
}