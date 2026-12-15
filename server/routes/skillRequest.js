import express from "express";
import { createSkillRequest } from "../controllers/skillRequestController.js";
import {
  protect,
  authorizeRoles,
} from "../middleware/authmiddleware.js";

const router = express.Router();

// Employees can submit new skill requests.
router.post(
  "/",
  protect,
  authorizeRoles("EMPLOYEE"),
  createSkillRequest
);

export default router;