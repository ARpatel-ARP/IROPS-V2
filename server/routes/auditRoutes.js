import express from "express";
import { getAuditLogs } from "../controllers/auditController.js";
import { protect, authorizeRoles } from "../middleware/authmiddleware.js";
const router = express.Router();
router.get("/", protect, authorizeRoles("ADMIN"), getAuditLogs);
export default router;
