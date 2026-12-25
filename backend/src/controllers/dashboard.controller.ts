import { Request, Response } from "express";
import * as dashboardService from "../services/dashboard.service.js";
import { AppError } from "../utils/AppError.js";

// Express 5 forwards rejected promises to the error handler, so no try/catch is needed here
export const get = async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new AppError("Not authenticated", 401);
  const data = await dashboardService.getDashboard(req.user);
  res.status(200).json({ success: true, data });
};