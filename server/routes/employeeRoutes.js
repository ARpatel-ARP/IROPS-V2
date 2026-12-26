import express from "express";
import {
  createEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployeeSkills,
  updateEmployee,
  getMyAvailability,
} from "../controllers/employeeController.js";
import { protect, authorizeRoles } from "../middleware/authmiddleware.js";
const router = express.Router();
router.use(protect);
router.post("/", authorizeRoles("ADMIN"), createEmployee);
router.get("/availability/me", getMyAvailability);
router.get(
  "/",
  authorizeRoles("EMPLOYEE", "TEAM_MANAGER", "TASK_MANAGER", "ADMIN"),
  getEmployees,
);
router.get("/:id", getEmployeeById);
router.patch("/:id", authorizeRoles("ADMIN"), updateEmployee);
router.patch("/:id/skills", updateEmployeeSkills);
export default router;
