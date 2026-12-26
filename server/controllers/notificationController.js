import mongoose from "mongoose";
import Notification from "../models/Notification.js";
export const getMyNotifications = async (req, res) => {
  const data = await Notification.find({ recipient: req.employee._id }).populate("actor", "name employeeId").sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, count: data.length, unreadCount: data.filter((n) => !n.readAt).length, data });
};
export const markNotificationRead = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid notification ID." });
  const item = await Notification.findOneAndUpdate({ _id: req.params.id, recipient: req.employee._id }, { $set: { readAt: new Date() } }, { new: true });
  if (!item) return res.status(404).json({ success: false, message: "Notification not found." });
  res.json({ success: true, data: item });
};
export const markAllNotificationsRead = async (req, res) => {
  await Notification.updateMany({ recipient: req.employee._id, readAt: null }, { $set: { readAt: new Date() } });
  res.json({ success: true, message: "All notifications marked as read." });
};
