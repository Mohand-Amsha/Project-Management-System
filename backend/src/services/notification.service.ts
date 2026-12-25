import { Types } from "mongoose";
import { Notification, User } from "../models/index.js";
import type { NotificationType } from "../models/Notification.js";
import { emitToUser } from "../sockets/index.js";
import { AppError } from "../utils/AppError.js";
import type { JwtPayload } from "../utils/jwt.js";

const POPULATE = [
  { path: "actor", select: "name" },
  { path: "task", select: "key title" },
  { path: "project", select: "name" },
];

interface TaskRef {
  _id: Types.ObjectId;
  key: string;
  title: string;
  project: Types.ObjectId;
  assignee?: Types.ObjectId;
  reporter: Types.ObjectId;
}

/**
 * Saves a notification and pushes it live to the recipient.
 * It never throws: a notification problem must not make the real action
 * (assigning a task, posting a comment) fail.
 */
const notify = async (input: {
  recipientId: string;
  actorId: string;
  organizationId: string;
  type: NotificationType;
  projectId: Types.ObjectId;
  /** Left out for notifications about a whole project */
  task?: TaskRef;
  message: string;
}): Promise<void> => {
  if (input.recipientId === input.actorId) return; // never notify people about their own actions

  try {
    const notification = await Notification.create({
      user: input.recipientId,
      organization: input.organizationId,
      actor: input.actorId,
      type: input.type,
      task: input.task?._id,
      project: input.projectId,
      message: input.message,
    });
    await notification.populate(POPULATE);
    emitToUser(input.recipientId, "notification:new", notification);
  } catch (err) {
    console.error("Could not create notification:", err);
  }
};

const actorName = async (actorId: string): Promise<string> => {
  const actor = await User.findById(actorId).select("name");
  return actor?.name ?? "Someone";
};

/** "Sara assigned you WEB-12: Fix login" */
export const notifyTaskAssigned = async (
  task: TaskRef,
  assigneeId: string,
  auth: JwtPayload
): Promise<void> => {
  if (assigneeId === auth.userId) return;
  const name = await actorName(auth.userId);
  await notify({
    recipientId: assigneeId,
    actorId: auth.userId,
    organizationId: auth.organizationId,
    type: "task_assigned",
    projectId: task.project,
    task,
    message: `${name} assigned you ${task.key}: ${task.title}`,
  });
};

/** "Sara completed WEB-12: Fix login" goes to the assignee and the reporter (except whoever did it). */
export const notifyTaskCompleted = async (task: TaskRef, auth: JwtPayload): Promise<void> => {
  const recipients = new Set(
    [task.assignee, task.reporter].filter(Boolean).map((id) => id!.toString())
  );
  recipients.delete(auth.userId);
  if (recipients.size === 0) return;

  const name = await actorName(auth.userId);
  for (const recipientId of recipients) {
    await notify({
      recipientId,
      actorId: auth.userId,
      organizationId: auth.organizationId,
      type: "task_completed",
      projectId: task.project,
      task,
      message: `${name} completed ${task.key}: ${task.title}`,
    });
  }
};

/** 'Sara added you to the project "Website"' */
export const notifyAddedToProject = async (
  project: { _id: Types.ObjectId; name: string },
  userIds: string[],
  auth: JwtPayload
): Promise<void> => {
  const recipients = userIds.filter((id) => id !== auth.userId);
  if (recipients.length === 0) return;

  const name = await actorName(auth.userId);
  for (const recipientId of recipients) {
    await notify({
      recipientId,
      actorId: auth.userId,
      organizationId: auth.organizationId,
      type: "project_member_added",
      projectId: project._id,
      message: `${name} added you to the project "${project.name}"`,
    });
  }
};
/** The assignee and the reporter hear about new comments (except the author). */
export const notifyCommentAdded = async (task: TaskRef, auth: JwtPayload): Promise<void> => {
  const recipients = new Set(
    [task.assignee, task.reporter].filter(Boolean).map((id) => id!.toString())
  );
  recipients.delete(auth.userId);
  if (recipients.size === 0) return;

  const name = await actorName(auth.userId);
  for (const recipientId of recipients) {
    await notify({
      recipientId,
      actorId: auth.userId,
      organizationId: auth.organizationId,
      type: "comment_added",
      projectId: task.project,
      task,
      message: `${name} commented on ${task.key}: ${task.title}`,
    });
  }
};

/** The newest notifications plus how many are still unread. */
export const listNotifications = async (auth: JwtPayload) => {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ user: auth.userId }).populate(POPULATE).sort({ createdAt: -1 }).limit(30),
    Notification.countDocuments({ user: auth.userId, readAt: { $exists: false } }),
  ]);
  return { notifications, unreadCount };
};

export const markRead = async (id: string, auth: JwtPayload) => {
  const notification = await Notification.findOne({ _id: id, user: auth.userId });
  if (!notification) throw new AppError("Notification not found", 404);

  if (!notification.readAt) {
    notification.readAt = new Date();
    await notification.save();
  }
  return notification.populate(POPULATE);
};

export const markAllRead = async (auth: JwtPayload): Promise<void> => {
  await Notification.updateMany(
    { user: auth.userId, readAt: { $exists: false } },
    { $set: { readAt: new Date() } }
  );
};