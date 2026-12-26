import express from "express";
import { protect, authorizeRoles } from "../middleware/authmiddleware.js";
import { getOrganizationalTeams, createOrganizationalTeam, deactivateOrganizationalTeam } from "../controllers/organizationalTeamController.js";

const router = express.Router();
router.use(protect);
router.get("/", authorizeRoles("ADMIN"), getOrganizationalTeams);
router.post("/", authorizeRoles("ADMIN"), createOrganizationalTeam);
router.patch("/:id/deactivate", authorizeRoles("ADMIN"), deactivateOrganizationalTeam);
export default router;
