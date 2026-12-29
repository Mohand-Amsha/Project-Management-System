import { Router } from "express";
import * as decisionController from "../controllers/decision.controller.js";
import { protect } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { createDecisionSchema, decisionIdSchema, listDecisionsSchema } from "../validators/decision.validator.js";

// ---------- Nested under a project: /api/projects/:projectId/decisions ----------
export const projectDecisionRoutes = Router({ mergeParams: true });
projectDecisionRoutes.use(protect);
projectDecisionRoutes
  .route("/")
  .get(validate(listDecisionsSchema), decisionController.list)
  .post(validate(createDecisionSchema), decisionController.create);

// ---------- Standalone: /api/decisions/:id ----------
export const decisionRoutes = Router();
decisionRoutes.use(protect);
decisionRoutes.route("/:id").delete(validate(decisionIdSchema), decisionController.remove);