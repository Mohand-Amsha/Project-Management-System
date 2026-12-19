import { Router } from "express";
import * as organizationController from "../controllers/organization.controller.js";
import { authorize, protect } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { updateOrganizationSchema } from "../validators/organization.validator.js";

const router = Router();

router.use(protect);

// Anyone in the organization can see it; only admins can rename it
router.get("/", organizationController.get);
router.patch("/", authorize("admin"), validate(updateOrganizationSchema), organizationController.update);

export default router;