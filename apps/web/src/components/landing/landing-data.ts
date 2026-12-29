export type ColumnId = "todo" | "in_progress" | "done";
export type Priority = "High" | "Medium" | "Low";

export interface DemoComment {
  author: string;
  text: string;
  time: string;
}

export interface DemoTask {
  id: string;
  key: string;
  title: string;
  priority: Priority;
  status: ColumnId;
  assignee: { name: string; initials: string; color: string };
  /** First and last day on the timeline (0 to 13) */
  start: number;
  end: number;
  comments: DemoComment[];
}

export const COLUMNS: { id: ColumnId; title: string; dot: string; bar: string }[] = [
  { id: "todo", title: "To do", dot: "bg-slate-400", bar: "bg-slate-400 dark:bg-slate-500" },
  { id: "in_progress", title: "In progress", dot: "bg-blue-500", bar: "bg-blue-500" },
  { id: "done", title: "Done", dot: "bg-emerald-500", bar: "bg-emerald-500" },
];

export const PRIORITY_STYLES: Record<Priority, string> = {
  High: "bg-red-500/15 text-red-700 dark:text-red-300",
  Medium: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  Low: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
};

const SARA = { name: "Sara", initials: "SA", color: "bg-violet-500" };
const OMAR = { name: "Omar", initials: "OM", color: "bg-emerald-500" };
const LINA = { name: "Lina", initials: "LI", color: "bg-amber-500" };
const YUSUF = { name: "Yusuf", initials: "YU", color: "bg-sky-500" };

export const INITIAL_TASKS: DemoTask[] = [
  {
    id: "web-12",
    key: "WEB-12",
    title: "Design the pricing page",
    priority: "Medium",
    status: "todo",
    assignee: LINA,
    start: 6,
    end: 10,
    comments: [
      { author: "Sara", text: "Three plans is enough. Keep the free one visible.", time: "2h ago" },
      { author: "Lina", text: "Sketches are in the files tab, comments welcome.", time: "1h ago" },
    ],
  },
  {
    id: "web-14",
    key: "WEB-14",
    title: "Write onboarding emails",
    priority: "Low",
    status: "todo",
    assignee: YUSUF,
    start: 9,
    end: 13,
    comments: [{ author: "Omar", text: "Can we send the first one right after sign-up?", time: "Yesterday" }],
  },
  {
    id: "web-9",
    key: "WEB-9",
    title: "Real-time notifications",
    priority: "High",
    status: "in_progress",
    assignee: OMAR,
    start: 2,
    end: 8,
    comments: [
      { author: "Omar", text: "Sockets are connected, working on the unread badge.", time: "3h ago" },
      { author: "Sara", text: "Nice. Remember to test with two browsers.", time: "2h ago" },
    ],
  },
  {
    id: "web-11",
    key: "WEB-11",
    title: "File attachments",
    priority: "Medium",
    status: "in_progress",
    assignee: SARA,
    start: 4,
    end: 10,
    comments: [{ author: "Sara", text: "Limit is 10 MB per file for now.", time: "5h ago" }],
  },
  {
    id: "web-3",
    key: "WEB-3",
    title: "Kanban board",
    priority: "High",
    status: "done",
    assignee: SARA,
    start: 0,
    end: 4,
    comments: [{ author: "Lina", text: "Dragging feels great. Shipping it.", time: "2d ago" }],
  },
  {
    id: "web-7",
    key: "WEB-7",
    title: "Sign-in and sessions",
    priority: "High",
    status: "done",
    assignee: OMAR,
    start: 0,
    end: 3,
    comments: [],
  },
];