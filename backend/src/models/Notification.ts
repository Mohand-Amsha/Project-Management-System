import mongoose, { Schema, Document, Types } from "mongoose";

export type NotificationType = "task_assigned" | "comment_added" | "task_completed" | "task_reopened" | "project_member_added" ;

export interface INotification extends Document {
  _id: Types.ObjectId;
  /** Who receives it */
  user: Types.ObjectId;
  organization: Types.ObjectId;
  /** Who caused it (the person who assigned the task or wrote the comment) */
  actor: Types.ObjectId;
  type: NotificationType;
  task?: Types.ObjectId;
  project: Types.ObjectId;
  /** Ready-to-show sentence, e.g. "Sara assigned you WEB-12: Fix login" */
  message: string;
  /** Empty until the user reads it */
  readAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    organization: { type: Schema.Types.ObjectId, ref: "Organization", required: true },
    actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["task_assigned", "comment_added", "task_completed", "project_member_added"], required: true },
    task: { type: Schema.Types.ObjectId, ref: "Task" },
    project: { type: Schema.Types.ObjectId, ref: "Project", required: true },
    message: { type: String, required: true, maxlength: 300 },
    readAt: { type: Date },
  },
  { timestamps: true }
);

// A user's newest notifications, and their unread count
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, readAt: 1 });

export const Notification = mongoose.model<INotification>("Notification", notificationSchema);