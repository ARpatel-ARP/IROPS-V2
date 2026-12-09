import express from "express";
import {
  loginEmployee,
  registerEmployee,
  getPendingRoleRequests,
  reviewRoleRequest,
} from "../controllers/authController.js";
import { authorizeRoles, protect } from "../middleware/authmiddleware.js";

const router = express.Router();
router.post("/register", registerEmployee);
router.post("/login", loginEmployee);
router.get("/me", protect, (req, res) =>
  res.json({ success: true, employee: req.employee }),
);
router.get(
  "/role-requests",
  protect,
  authorizeRoles("ADMIN"),
  getPendingRoleRequests,
);
router.patch(
  "/role-requests/:employeeId",
  protect,
  authorizeRoles("ADMIN"),
  reviewRoleRequest,
);
router.get(
  "/task-manager-check",
  protect,
  authorizeRoles("TASK_MANAGER"),
  (req, res) =>
    res.json({
      success: true,
      message: "Task Manager access granted.",
      employee: req.employee.name,
    }),
);
export default router;
