import express from "express";
import {
  createTemporaryTeam,
  getTemporaryTeams,
  addTeamMember,
  removeTeamMember,
  updateTemporaryTeam,
} from "../controllers/teamController.js";
import { protect, authorizeRoles } from "../middleware/authmiddleware.js";
const router = express.Router();
router.use(protect, authorizeRoles("TASK_MANAGER", "ADMIN"));
router.get("/", getTemporaryTeams);
router.post("/", createTemporaryTeam);
router.patch("/:id", updateTemporaryTeam);
router.post("/:id/members", addTeamMember);
router.delete("/:id/members/:memberId", removeTeamMember);
export default router;
