export interface AppNotification {
  _id: string;
  type: "task_assigned" | "comment_added" | "task_completed" | "project_member_added";  /** Ready-to-show sentence, e.g. "Sara assigned you WEB-12: Fix login" */
  message: string;
  actor: { _id: string; name: string } | null;
  /** null when the task was deleted after the notification was created */
  task: { _id: string; key: string; title: string } | null;
  project: { _id: string; name: string } | null;
  /** Empty until the user reads it */
  readAt?: string | null;
  createdAt: string;
}

export interface NotificationsResponse {
  notifications: AppNotification[];
  unreadCount: number;
}