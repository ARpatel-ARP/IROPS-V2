import Notification from "../models/Notification.js";
export const notify = async ({ recipient, actor = null, type, title, message, entityType = "", entityId = null }) => {
  if (!recipient) return null;
  return Notification.create({ recipient, actor, type, title, message, entityType, entityId });
};
