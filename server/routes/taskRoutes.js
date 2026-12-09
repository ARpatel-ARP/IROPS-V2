import express from "express";
import {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
} from "../controllers/taskController.js";
import { protect, authorizeRoles } from "../middleware/authmiddleware.js";
const router = express.Router();
router.use(protect);
router.get("/", getTasks);
router.get("/:id", getTaskById);
router.post("/", authorizeRoles("TASK_MANAGER", "ADMIN"), createTask);
router.patch("/:id", authorizeRoles("TASK_MANAGER", "ADMIN"), updateTask);
export default router;
