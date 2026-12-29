export type TaskStatus = "todo" | "in_progress" | "review" | "done";
export type TaskPriority = "low" | "medium" | "high" | "urgent";

export interface TaskUser {
  _id: string;
  name: string;
  email: string;
  avatar?: string;
}

export interface Task {
  _id: string;
  /** Human-readable ID such as "WEB-42" */
  key: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** Project id (not populated by the API) */
  project: string;
  reporter?: TaskUser;
  assignee?: TaskUser | null;
  labels?: string[];
  /** Ordering inside a status column; may be fractional or negative */
  position: number;
    /** Ids of tasks that must finish before this one can start */
  dependsOn?: string[];
  startDate?: string | null ;
  dueDate?: string | null;
  completedAt?: string | null;
  /** How many comments / files the task has (sent with the project's task list) */
  commentCount?: number;
  attachmentCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskPayload {
  title: string;
  description?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  /** Member id, or null to unassign */
  assignee?: string | null;
  /** Ids of tasks that must finish before this one can start */
  dependsOn?: string[];
  /** ISO datetime, or null to clear */
  startDate?: string | null;
  dueDate?: string | null;
  labels?: string[];
  position?: number;
}


/** A task from "My Tasks": the project is populated so we can show its name and colour */
export type MyTask = Omit<Task, "project"> & {
  project: { _id: string; name: string; key: string; color: string };
};