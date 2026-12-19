import { Types } from "mongoose";
import { Project, Task } from "../models/index.js";
import type { TaskPriority, TaskStatus } from "../models/index.js";
import { JwtPayload } from "../utils/jwt.js";

const PRIORITY_RANK: Record<TaskPriority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
const UPCOMING_LIMIT = 8;
const RECENT_PROJECTS_LIMIT = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

interface Rankable {
  dueDate?: Date | null;
  priority: TaskPriority;
  updatedAt: Date;
}

/**
 * Orders a person's open tasks for the "Up next" list: tasks with a due date
 * first, soonest first (so overdue ones lead), then undated tasks by priority.
 */
export const rankUpcoming = <T extends Rankable>(tasks: T[], limit = UPCOMING_LIMIT): T[] =>
  [...tasks]
    .sort((a, b) => {
      if (a.dueDate && b.dueDate) return a.dueDate.getTime() - b.dueDate.getTime();
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return (
        PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
        b.updatedAt.getTime() - a.updatedAt.getTime()
      );
    })
    .slice(0, limit);

export interface StatusCountRow {
  _id: { project: Types.ObjectId; status: TaskStatus };
  count: number;
}

/** Turns "tasks per (project, status)" rows into overall status totals and per-project progress. */
export const summarizeCounts = (rows: StatusCountRow[]) => {
  const statusBreakdown: Record<TaskStatus, number> = {
    todo: 0,
    in_progress: 0,
    review: 0,
    done: 0,
  };
  const perProject = new Map<string, { total: number; done: number }>();

  for (const row of rows) {
    if (!(row._id.status in statusBreakdown)) continue; // ignore unexpected values
    statusBreakdown[row._id.status] += row.count;

    const key = row._id.project.toString();
    const entry = perProject.get(key) ?? { total: 0, done: 0 };
    entry.total += row.count;
    if (row._id.status === "done") entry.done += row.count;
    perProject.set(key, entry);
  }

  return { statusBreakdown, perProject };
};

interface OpenTaskRow {
  _id: Types.ObjectId;
  key: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: Date | null;
  updatedAt: Date;
  project: { _id: Types.ObjectId; name: string; key: string; color: string };
}

/**
 * Personal overview for the signed-in user. Scope matches the Projects list:
 * only non-archived projects the user is a member of.
 */
export const getDashboard = async (auth: JwtPayload) => {
  const organization = new Types.ObjectId(auth.organizationId);
  const userId = new Types.ObjectId(auth.userId);

  const projects = await Project.find({
    organization,
    members: userId,
    status: { $ne: "archived" },
  })
    .select("name key color status updatedAt")
    .sort({ updatedAt: -1 });

  const projectIds = projects.map((p) => p._id);
  const now = new Date();
  const weekAhead = new Date(now.getTime() + 7 * DAY_MS);
  const weekAgo = new Date(now.getTime() - 7 * DAY_MS);

  const mine = { project: { $in: projectIds }, assignee: userId };
  const open = { ...mine, status: { $ne: "done" as const } };

  const [openAssigned, overdue, dueThisWeek, completedLast7Days, counts, openTasks] =
    await Promise.all([
      Task.countDocuments(open),
      Task.countDocuments({ ...open, dueDate: { $lt: now } }),
      Task.countDocuments({ ...open, dueDate: { $gte: now, $lte: weekAhead } }),
      Task.countDocuments({ ...mine, status: "done", completedAt: { $gte: weekAgo } }),
      Task.aggregate<StatusCountRow>([
        { $match: { project: { $in: projectIds } } },
        { $group: { _id: { project: "$project", status: "$status" }, count: { $sum: 1 } } },
      ]),
      // Enough to rank in memory; people rarely have more open tasks than this
      Task.find(open)
        .select("key title status priority dueDate updatedAt project")
        .limit(200)
        .populate("project", "name key color")
        .lean(),
    ]);

  const { statusBreakdown, perProject } = summarizeCounts(counts);

  const upcomingTasks = rankUpcoming(openTasks as unknown as OpenTaskRow[]);

  const recentProjects = projects.slice(0, RECENT_PROJECTS_LIMIT).map((p) => {
    const progress = perProject.get(p._id.toString()) ?? { total: 0, done: 0 };
    return {
      _id: p._id,
      name: p.name,
      key: p.key,
      color: p.color,
      status: p.status,
      totalTasks: progress.total,
      doneTasks: progress.done,
    };
  });

  return {
    stats: {
      projects: projects.length,
      openAssigned,
      overdue,
      dueThisWeek,
      completedLast7Days,
    },
    statusBreakdown,
    upcomingTasks,
    recentProjects,
  };
};