import AuditLog from "../models/AuditLog.js";
import mongoose from "mongoose";
export const getAuditLogs = async (req, res) => {
  const filter = {};
  if (req.query.entityType) filter.entityType = req.query.entityType;
  if (req.query.entityId) {
    if (!mongoose.isValidObjectId(req.query.entityId))
      return res
        .status(400)
        .json({ success: false, message: "Invalid entityId." });
    filter.entityId = req.query.entityId;
  }
  const data = await AuditLog.find(filter)
    .populate("actor", "name employeeId roles")
    .sort({ createdAt: -1 })
    .limit(Math.min(Number(req.query.limit) || 100, 500));
  res.json({ success: true, count: data.length, data });
};
