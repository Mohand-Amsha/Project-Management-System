import { Request, Response, NextFunction } from "express";
import * as authService from "../services/auth.service.js";
import { AppError } from "../utils/AppError.js";

export const register = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await authService.registerUser(req.body);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await authService.loginUser(req.body);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

export const inviteInfo = async (
  req: Request<{ token: string }>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const info = await authService.getInviteInfo(req.params.token);
    res.status(200).json({ success: true, data: info });
  } catch (err) {
    next(err);
  }
};

export const acceptInvite = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await authService.acceptInvite(req.body);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

export const me = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) throw new AppError("Not authenticated", 401);
    const user = await authService.getCurrentUser(req.user.userId);
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

export const updateMe = async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new AppError("Not authenticated", 401);
  const user = await authService.updateProfile(req.user.userId, req.body);
  res.status(200).json({ success: true, data: user });
};

export const changePassword = async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new AppError("Not authenticated", 401);
  await authService.changePassword(req.user.userId, req.body);
  res.status(200).json({ success: true, message: "Password updated" });
};

export const refresh = async (req: Request, res: Response): Promise<void> => {
  const tokens = await authService.refreshSession(req.body);
  res.status(200).json({ success: true, data: tokens });
};

export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  await authService.requestPasswordReset(req.body);
  // The same answer for every email, so the response never reveals who has an account
  res.status(200).json({
    success: true,
    message: "If an account exists for that email, a reset link is on its way.",
  });
};

export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  await authService.resetPassword(req.body);
  res.status(200).json({ success: true, message: "Password updated. You can sign in now." });
};