import mongoose from "mongoose";
const schema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true, index: true },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", default: null },
  type: { type: String, required: true, trim: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  message: { type: String, required: true, trim: true, maxlength: 500 },
  entityType: { type: String, default: "" },
  entityId: { type: mongoose.Schema.Types.ObjectId, default: null },
  readAt: { type: Date, default: null },
}, { timestamps: true });
schema.index({ recipient: 1, readAt: 1, createdAt: -1 });
export default mongoose.model("Notification", schema);
