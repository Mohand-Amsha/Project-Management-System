import type { Metadata } from "next";
import Link from "next/link";

import { AuthButtons } from "@/components/landing/AuthButtons";
import { BentoGrid } from "@/components/landing/BentoGrid";
import { HeroBoard } from "@/components/landing/HeroBoard";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { LandingBackground } from "@/components/landing/LandingBackground";
import { MotionRoot } from "@/components/landing/MotionRoot";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export const metadata: Metadata = {
  title: "ProjectFlow | Plan, track and ship your projects",
  description:
    "ProjectFlow is a project management app for teams: Kanban boards, a Gantt timeline, task dependencies, comments, files and live notifications.",
};

export default function LandingPage() {
  return (
    <MotionRoot>
      <div className="min-h-screen bg-background text-foreground">
        {/* ---------- Top bar ---------- */}
        <header className="glass sticky top-0 z-40 rounded-none border-x-0 border-t-0">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <Link href="/" className="text-xl font-bold tracking-tight">
              ProjectFlow
            </Link>
            <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
              <a href="#features" className="transition-colors hover:text-foreground">Features</a>
              <a href="#how-it-works" className="transition-colors hover:text-foreground">How it works</a>
            </nav>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <AuthButtons />
            </div>
          </div>
        </header>

        <main>
          {/* ---------- Hero ---------- */}
          <section className="relative isolate">
            <LandingBackground />
            <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-24 pt-14 sm:px-6 md:pt-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-10">
              <div>
                <p className="glass mb-5 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium text-muted-foreground">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  Project management for modern teams
                </p>
                <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                  Plan the work.
                  <span className="pf-shimmer block">Ship it together.</span>
                </h1>
                <p className="mt-5 max-w-xl text-lg text-muted-foreground">
                  ProjectFlow brings your tasks, deadlines and conversations into one place, with
                  boards, a timeline and live updates, so everyone knows what is next.
                </p>
                <div className="mt-9">
                  <AuthButtons large />
                </div>
                <p className="mt-3 text-sm text-muted-foreground">Free to start. No credit card.</p>
              </div>

              <HeroBoard />
            </div>
          </section>

          {/* ---------- Features ---------- */}
          <section id="features" className="scroll-mt-16">
            <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
              <div className="mx-auto max-w-2xl text-center">
                <h2 className="text-3xl font-bold tracking-tight">Everything a team needs, nothing it does not</h2>
                <p className="mt-3 text-muted-foreground">
                  Simple enough to start today, powerful enough to run a real project.
                </p>
              </div>
              <div className="mt-12">
                <BentoGrid />
              </div>
            </div>
          </section>

          {/* ---------- How it works ---------- */}
          <section id="how-it-works" className="scroll-mt-16 border-t">
            <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 md:py-24">
              <h2 className="mb-14 text-center text-3xl font-bold tracking-tight">Up and running in three steps</h2>
              <HowItWorks />
            </div>
          </section>

          {/* ---------- Closing call to action ---------- */}
          <section className="relative isolate overflow-hidden border-t">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-72 bg-gradient-to-t from-violet-500/15 via-indigo-500/5 to-transparent"
            />
            <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-16 text-center sm:px-6 md:py-24">
              <h2 className="text-3xl font-bold tracking-tight">Ready to get organized?</h2>
              <p className="mt-3 text-muted-foreground">Create your free workspace and add your first project in minutes.</p>
              <div className="mt-9">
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
    </MotionRoot>
  );
}