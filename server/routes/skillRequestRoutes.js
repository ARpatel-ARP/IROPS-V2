import express from "express";
import {
  createSkillRequest,
  getSkillRequests,
  approveSkillRequest,
  rejectSkillRequest,
} from "../controllers/skillRequestController.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authmiddleware.js";

const router = express.Router();

// Employee: submit a new skill request
router.post(
  "/",
  protect,
  authorizeRoles("EMPLOYEE"),
  createSkillRequest
);

// Admin: view all skill requests
router.get(
  "/",
  protect,
  authorizeRoles("ADMIN"),
  getSkillRequests
);

// Admin: approve a skill request
router.patch(
  "/:id/approve",
  protect,
  authorizeRoles("ADMIN"),
  approveSkillRequest
);

// Admin: reject a skill request
router.patch(
  "/:id/reject",
  protect,
  authorizeRoles("ADMIN"),
  rejectSkillRequest
);

export default router;