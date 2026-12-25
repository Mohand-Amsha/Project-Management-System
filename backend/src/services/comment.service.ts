import { Comment, Task } from "../models/index.js";
import { AppError } from "../utils/AppError.js";
import { JwtPayload } from "../utils/jwt.js";
import { assertProjectAccess } from "./task.service.js";
import type { CreateCommentInput, UpdateCommentInput } from "../validators/comment.validator.js";
import { notifyCommentAdded } from "./notification.service.js";
const POPULATE = { path: "author", select: "name email avatar" };

/** Loads the task and checks the caller can see its project. 404 hides tasks from other organizations. */
const loadTask = async (taskId: string, auth: JwtPayload) => {
  const task = await Task.findOne({ _id: taskId, organization: auth.organizationId });
  if (!task) throw new AppError("Task not found", 404);
  await assertProjectAccess(task.project.toString(), auth);
  return task;
};

export const listComments = async (taskId: string, auth: JwtPayload) => {
  await loadTask(taskId, auth);
  return Comment.find({ task: taskId, organization: auth.organizationId })
    .populate(POPULATE)
    .sort({ createdAt: 1 });
};

export const createComment = async (
  taskId: string,
  input: CreateCommentInput,
  auth: JwtPayload
) => {
  const task = await loadTask(taskId, auth);

  const comment = await Comment.create({
    task: task._id,
    project: task.project,
    organization: auth.organizationId,
    author: auth.userId,
    content: input.content,
  });
  await notifyCommentAdded(task, auth);   
  return comment.populate(POPULATE);
};

/** Loads a comment and re-checks access to its task's project, in case the user was removed from it. */
const loadComment = async (commentId: string, auth: JwtPayload) => {
  const comment = await Comment.findOne({ _id: commentId, organization: auth.organizationId });
  if (!comment) throw new AppError("Comment not found", 404);
  await assertProjectAccess(comment.project.toString(), auth);
  return comment;
};

/** Only the author can edit their own comment. */
export const updateComment = async (
  commentId: string,
  input: UpdateCommentInput,
  auth: JwtPayload
) => {
  const comment = await loadComment(commentId, auth);
  if (comment.author.toString() !== auth.userId) {
    throw new AppError("You can only edit your own comments", 403);
  }

  comment.content = input.content;
  comment.editedAt = new Date();
  await comment.save();

  return comment.populate(POPULATE);
};

/** The author or an admin can delete a comment. */
export const deleteComment = async (commentId: string, auth: JwtPayload): Promise<void> => {
  const comment = await loadComment(commentId, auth);
  if (comment.author.toString() !== auth.userId && auth.role !== "admin") {
    throw new AppError("Only the author or an admin can delete this comment", 403);
  }
  await comment.deleteOne();
};