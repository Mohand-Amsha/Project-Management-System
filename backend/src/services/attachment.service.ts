import path from "path";
import { Types } from "mongoose";
import { Attachment, Task } from "../models/index.js";
import { AppError } from "../utils/AppError.js";
import { JwtPayload } from "../utils/jwt.js";
import { UPLOAD_DIR, removeStoredFile } from "../middleware/upload.js";
import { assertProjectAccess } from "./task.service.js";

const POPULATE = { path: "uploadedBy", select: "name email avatar" };

/** Loads the task and checks the caller can see its project. 404 hides tasks from other organizations. */
const loadTask = async (taskId: string, auth: JwtPayload) => {
  const task = await Task.findOne({ _id: taskId, organization: auth.organizationId });
  if (!task) throw new AppError("Task not found", 404);
  await assertProjectAccess(task.project.toString(), auth);
  return task;
};

export const listAttachments = async (taskId: string, auth: JwtPayload) => {
  await loadTask(taskId, auth);
  return Attachment.find({ task: taskId, organization: auth.organizationId })
    .populate(POPULATE)
    .sort({ createdAt: -1 });
};

/**
 * The file is already on disk when this runs (multer saves it first).
 * If anything fails here, the file is removed again so nothing is left behind.
 */
export const createAttachment = async (
  taskId: string,
  file: Express.Multer.File | undefined,
  auth: JwtPayload
) => {
  if (!file) throw new AppError("Choose a file to upload", 400);

  try {
    const task = await loadTask(taskId, auth);

    // multer gives the name as latin1; convert so non-English names (Arabic ...) stay readable
    const originalName = Buffer.from(file.originalname, "latin1").toString("utf8").slice(0, 255);

    const attachment = await Attachment.create({
      task: task._id,
      project: task.project,
      organization: auth.organizationId,
      uploadedBy: auth.userId,
      originalName,
      storedName: file.filename,
      mimeType: file.mimetype,
      size: file.size,
    });
    return attachment.populate(POPULATE);
  } catch (err) {
    await removeStoredFile(file.filename);
    throw err;
  }
};

const loadAttachment = async (id: string, auth: JwtPayload) => {
  const attachment = await Attachment.findOne({ _id: id, organization: auth.organizationId });
  if (!attachment) throw new AppError("File not found", 404);
  await assertProjectAccess(attachment.project.toString(), auth);
  return attachment;
};

/** Returns what the controller needs to send the file. */
export const getDownload = async (id: string, auth: JwtPayload) => {
  const attachment = await loadAttachment(id, auth);
  return {
    filePath: path.join(UPLOAD_DIR, path.basename(attachment.storedName)),
    originalName: attachment.originalName,
  };
};

/** The person who uploaded a file, or an admin, can delete it. */
export const deleteAttachment = async (id: string, auth: JwtPayload): Promise<void> => {
  const attachment = await loadAttachment(id, auth);
  if (attachment.uploadedBy.toString() !== auth.userId && auth.role !== "admin") {
    throw new AppError("Only the uploader or an admin can delete this file", 403);
  }
  await removeStoredFile(attachment.storedName);
  await attachment.deleteOne();
};

/** Used when a task is deleted: removes all its files from disk and the database. */
export const deleteTaskAttachments = async (taskId: Types.ObjectId): Promise<void> => {
  const files = await Attachment.find({ task: taskId }).select("storedName");
  await Promise.all(files.map((f) => removeStoredFile(f.storedName)));
  await Attachment.deleteMany({ task: taskId });
};