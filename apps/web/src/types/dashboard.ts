import type { TaskPriority, TaskStatus } from "@/types/task";

export interface DashboardStats {
  projects: number;
  openAssigned: number;
  overdue: number;
  dueThisWeek: number;
  completedLast7Days: number;
}

export interface UpcomingTask {
  _id: string;
  key: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string | null;
  project: { _id: string; name: string; key: string; color: string };
}

export interface RecentProject {
  _id: string;
  name: string;
  key: string;
  color: string;
  status: string;
  totalTasks: number;
  doneTasks: number;
}

export interface DashboardData {
  stats: DashboardStats;
  statusBreakdown: Record<TaskStatus, number>;
  upcomingTasks: UpcomingTask[];
  recentProjects: RecentProject[];
}