import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      default: null,
    },
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    entityId: { type: mongoose.Schema.Types.ObjectId, required: true },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
    reason: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true },
);
schema.index({ entityType: 1, entityId: 1, createdAt: -1 });
export default mongoose.model("AuditLog", schema);
