import express from "express";
import {
  createInterest,
  getMyInterests,
  getManagerQueue,
  reviewByHomeManager,
  getTaskManagerQueue,
  decideByTaskManager,
  withdrawInterest,
  getAllInterests,
  getSelectedCandidates,
} from "../controllers/interestController.js";
import { protect, authorizeRoles } from "../middleware/authmiddleware.js";
const router = express.Router();
router.use(protect);
router.post("/", authorizeRoles("EMPLOYEE"), createInterest);
router.get("/mine", getMyInterests);
router.get(
  "/manager-queue",
  authorizeRoles("TEAM_MANAGER", "ADMIN"),
  getManagerQueue,
);
router.patch(
  "/:id/home-manager-decision",
  authorizeRoles("TEAM_MANAGER", "ADMIN"),
  reviewByHomeManager,
);
router.get(
  "/task-manager-queue",
  authorizeRoles("TASK_MANAGER", "ADMIN"),
  getTaskManagerQueue,
);
router.get("/selected", authorizeRoles("TASK_MANAGER", "ADMIN"), getSelectedCandidates);
router.patch(
  "/:id/task-manager-decision",
  authorizeRoles("TASK_MANAGER", "ADMIN"),
  decideByTaskManager,
);
router.patch("/:id/withdraw", withdrawInterest);
router.get("/", authorizeRoles("ADMIN"), getAllInterests);
export default router;
