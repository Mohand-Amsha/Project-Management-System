import { Router } from "express";
import * as dashboardController from "../controllers/dashboard.controller.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.get("/", protect, dashboardController.get);

export default router;