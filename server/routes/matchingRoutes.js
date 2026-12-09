import express from "express";
import { matchEmployeesToTask } from "../controllers/matchController.js";
import { protect, authorizeRoles } from "../middleware/authmiddleware.js";
const router = express.Router();
router.get(
  "/task/:taskId",
  protect,
  authorizeRoles("TASK_MANAGER", "ADMIN"),
  matchEmployeesToTask,
);
export default router;
