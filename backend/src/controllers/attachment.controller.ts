import { Request, Response } from "express";
import * as attachmentService from "../services/attachment.service.js";
import { AppError } from "../utils/AppError.js";
import type { JwtPayload } from "../utils/jwt.js";

const requireUser = (req: Request): JwtPayload => {
  if (!req.user) throw new AppError("Not authenticated", 401);
  return req.user;
};

export const list = async (req: Request<{ taskId: string }>, res: Response): Promise<void> => {
  const files = await attachmentService.listAttachments(req.params.taskId, requireUser(req));
  res.status(200).json({ success: true, count: files.length, data: files });
};

export const create = async (req: Request<{ taskId: string }>, res: Response): Promise<void> => {
  const file = await attachmentService.createAttachment(req.params.taskId, req.file, requireUser(req));
  res.status(201).json({ success: true, data: file });
};

export const download = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
  const { filePath, originalName } = await attachmentService.getDownload(req.params.id, requireUser(req));
  res.download(filePath, originalName);
};

export const remove = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
  await attachmentService.deleteAttachment(req.params.id, requireUser(req));
  res.status(200).json({ success: true, message: "File deleted" });
};