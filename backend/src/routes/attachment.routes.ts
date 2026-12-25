import { Router } from "express";
import * as attachmentController from "../controllers/attachment.controller.js";
import { protect } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";
import { validate } from "../middleware/validate.js";
import { attachmentIdSchema, taskAttachmentsSchema } from "../validators/attachment.validator.js";

// ---------- Nested under a task: /api/tasks/:taskId/attachments ----------
export const taskAttachmentRoutes = Router({ mergeParams: true });

taskAttachmentRoutes.use(protect);

taskAttachmentRoutes
  .route("/")
  .get(validate(taskAttachmentsSchema), attachmentController.list)
  // The form field must be named "file"
  .post(validate(taskAttachmentsSchema), upload.single("file"), attachmentController.create);

// ---------- Standalone: /api/attachments/:id ----------
export const attachmentRoutes = Router();

attachmentRoutes.use(protect);

attachmentRoutes.get("/:id/download", validate(attachmentIdSchema), attachmentController.download);
attachmentRoutes.delete("/:id", validate(attachmentIdSchema), attachmentController.remove);