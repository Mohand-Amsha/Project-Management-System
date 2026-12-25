import { Router } from "express";
import * as commentController from "../controllers/comment.controller.js";
import { protect } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  commentIdSchema,
  createCommentSchema,
  listCommentsSchema,
  updateCommentSchema,
} from "../validators/comment.validator.js";

// ---------- Nested under a task: /api/tasks/:taskId/comments ----------
export const taskCommentRoutes = Router({ mergeParams: true });

taskCommentRoutes.use(protect);

taskCommentRoutes
  .route("/")
  .get(validate(listCommentsSchema), commentController.list)
  .post(validate(createCommentSchema), commentController.create);

// ---------- Standalone: /api/comments/:id ----------
export const commentRoutes = Router();

commentRoutes.use(protect);

commentRoutes
  .route("/:id")
  .patch(validate(updateCommentSchema), commentController.update)
  .delete(validate(commentIdSchema), commentController.remove);