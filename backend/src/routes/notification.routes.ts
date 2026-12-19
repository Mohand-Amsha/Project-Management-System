import { Router } from "express";
import * as notificationController from "../controllers/notification.controller.js";
import { protect } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { notificationIdSchema } from "../validators/notification.validator.js";

const router = Router();

router.use(protect);

router.get("/", notificationController.list);
// "read-all" must stay above "/:id/read" so it is never mistaken for an id
router.patch("/read-all", notificationController.readAll);
router.patch("/:id/read", validate(notificationIdSchema), notificationController.read);

export default router;