import { Request, Response } from "express";
import * as linkService from "../services/link.service.js";
import { AppError } from "../utils/AppError.js";
import type { JwtPayload } from "../utils/jwt.js";
import type { AddLinkInput } from "../validators/link.validator.js";

const requireUser = (req: Request): JwtPayload => {
  if (!req.user) throw new AppError("Not authenticated", 401);
  return req.user;
};

export const add = async (req: Request<{ id: string }, {}, AddLinkInput>, res: Response): Promise<void> => {
  const project = await linkService.addLink(req.params.id, req.body, requireUser(req));
  res.status(201).json({ success: true, data: project });
};

export const remove = async (req: Request<{ id: string; linkId: string }>, res: Response): Promise<void> => {
  const project = await linkService.removeLink(req.params.id, req.params.linkId, requireUser(req));
  res.status(200).json({ success: true, data: project });
};