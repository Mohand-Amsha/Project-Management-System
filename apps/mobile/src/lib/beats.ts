export type AuthMode = "login" | "signup";

export interface BeatSegment {
  id: "problem" | "promise" | "product" | "features" | "payoff" | "outro";
  label: string;
  /** Start and end of the beat, in seconds on the 0–30s scrubber. */
  from: number;
  to: number;
  caption: Record<AuthMode, string>;
}

export const TOTAL_SECONDS = 30;
/** How long autoplay stays on each beat. */
export const BEAT_MS = 3500;

export const BEATS: readonly BeatSegment[] = [
  {
    id: "problem",
    label: "Problem",
    from: 0,
    to: 5,
    caption: {
      login: "Tasks in chat, deadlines in a spreadsheet, status in someone's head.",
      signup: "Work is scattered across five tools and nobody sees the whole sprint.",
    },
  },
  {
    id: "promise",
    label: "Promise",
    from: 5,
    to: 10,
    caption: {
      login: "One place where the whole team sees what is moving and what is stuck.",
      signup: "One workspace for your whole team, ready in about a minute.",
    },
  },
  {
    id: "product",
    label: "Product",
    from: 10,
    to: 16,
    caption: {
      login: "Your board is where you left it. Cards, owners and due dates in view.",
      signup: "A board your team can use today: columns, cards, owners, due dates.",
    },
  },
  {
    id: "features",
    label: "Features",
    from: 16,
    to: 22,
    caption: {
      login: "Late cards flag themselves, so nothing slips past its due date.",
      signup: "Timeline, calendar, comments and invites come with every workspace.",
    },
  },
  {
    id: "payoff",
    label: "Payoff",
    from: 22,
    to: 27,
    caption: {
      login: "Fewer status meetings. You see the sprint before standup starts.",
      signup: "Fewer status meetings. Everyone sees the sprint without asking.",
    },
  },
  {
    id: "outro",
    label: "Outro",
    from: 27,
    to: 30,
    caption: {
      login: "Welcome back. Your sprint is waiting.",
      signup: "Create your workspace and ship the first sprint.",
    },
  },
];

/** /login resumes the product, /signup opens on the promise. */
export function defaultBeat(mode: AuthMode): number {
  return mode === "login" ? 2 : 1;
}

/** Next beat for autoplay; wraps to the first. */
export function nextBeat(index: number): number {
  return (index + 1) % BEATS.length;
}