import { Request, Response } from "express";
import * as commentService from "../services/comment.service.js";
import { AppError } from "../utils/AppError.js";
import type { JwtPayload } from "../utils/jwt.js";
import type { CreateCommentInput, UpdateCommentInput } from "../validators/comment.validator.js";

// Express 5 forwards rejected promises to the error handler, so no try/catch is needed here

const requireUser = (req: Request): JwtPayload => {
  if (!req.user) throw new AppError("Not authenticated", 401);
  return req.user;
};

export const list = async (req: Request<{ taskId: string }>, res: Response): Promise<void> => {
  const comments = await commentService.listComments(req.params.taskId, requireUser(req));
  res.status(200).json({ success: true, count: comments.length, data: comments });
};

export const create = async (
  req: Request<{ taskId: string }, {}, CreateCommentInput>,
  res: Response
): Promise<void> => {
  const comment = await commentService.createComment(
    req.params.taskId,
    req.body,
    requireUser(req)
  );
  res.status(201).json({ success: true, data: comment });
};

export const update = async (
  req: Request<{ id: string }, {}, UpdateCommentInput>,
  res: Response
): Promise<void> => {
  const comment = await commentService.updateComment(req.params.id, req.body, requireUser(req));
  res.status(200).json({ success: true, data: comment });
};

export const remove = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
  await commentService.deleteComment(req.params.id, requireUser(req));
  res.status(200).json({ success: true, message: "Comment deleted" });
};