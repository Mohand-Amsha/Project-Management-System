import { Request, Response } from "express";
import * as notificationService from "../services/notification.service.js";
import { AppError } from "../utils/AppError.js";
import type { JwtPayload } from "../utils/jwt.js";

// Express 5 forwards rejected promises to the error handler, so no try/catch is needed here

const requireUser = (req: Request): JwtPayload => {
  if (!req.user) throw new AppError("Not authenticated", 401);
  return req.user;
};

export const list = async (req: Request, res: Response): Promise<void> => {
  const data = await notificationService.listNotifications(requireUser(req));
  res.status(200).json({ success: true, data });
};

export const read = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
  const data = await notificationService.markRead(req.params.id, requireUser(req));
  res.status(200).json({ success: true, data });
};

export const readAll = async (req: Request, res: Response): Promise<void> => {
  await notificationService.markAllRead(requireUser(req));
  res.status(200).json({ success: true, message: "All notifications marked as read" });
};