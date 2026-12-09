import express from "express";
import {
  createSkill,
  getSkills,
  updateSkill,
  deleteSkill,
} from "../controllers/skillController.js";
import { protect, authorizeRoles } from "../middleware/authmiddleware.js";
const router = express.Router();
router.get("/", protect, getSkills);
router.post("/", protect, authorizeRoles("ADMIN"), createSkill);
router.patch("/:id", protect, authorizeRoles("ADMIN"), updateSkill);
router.delete("/:id", protect, authorizeRoles("ADMIN"), deleteSkill);
export default router;
