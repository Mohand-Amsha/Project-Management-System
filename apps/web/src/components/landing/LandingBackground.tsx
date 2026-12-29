/** Ambient light behind the hero: two soft orbs and a faint grid. Purely decorative. */
export function LandingBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden [mask-image:linear-gradient(to_bottom,#000_65%,transparent)]"
    >
      <div className="pf-grid absolute inset-0 opacity-60 dark:opacity-100" />
      <div className="pf-drift absolute -right-24 top-4 h-[30rem] w-[30rem] rounded-full bg-violet-500/25 blur-[110px] dark:bg-indigo-500/30" />
      <div
        className="pf-drift absolute -left-28 top-72 h-[26rem] w-[26rem] rounded-full bg-emerald-400/20 blur-[110px] dark:bg-emerald-500/20"
        style={{ animationDelay: "-8s" }}
      />
    </div>
  );
}
