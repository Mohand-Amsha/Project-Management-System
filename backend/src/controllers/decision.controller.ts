import { Request, Response } from "express";
import * as decisionService from "../services/decision.service.js";
import { AppError } from "../utils/AppError.js";
import type { JwtPayload } from "../utils/jwt.js";
import type { CreateDecisionInput } from "../validators/decision.validator.js";

const requireUser = (req: Request): JwtPayload => {
  if (!req.user) throw new AppError("Not authenticated", 401);
  return req.user;
};

export const list = async (req: Request<{ projectId: string }>, res: Response): Promise<void> => {
  const decisions = await decisionService.listDecisions(req.params.projectId, requireUser(req));
  res.status(200).json({ success: true, count: decisions.length, data: decisions });
};

export const create = async (
  req: Request<{ projectId: string }, {}, CreateDecisionInput>,
  res: Response
): Promise<void> => {
  const decision = await decisionService.createDecision(req.params.projectId, req.body, requireUser(req));
  res.status(201).json({ success: true, data: decision });
};

export const remove = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
  await decisionService.deleteDecision(req.params.id, requireUser(req));
  res.status(200).json({ success: true, message: "Decision deleted" });
};