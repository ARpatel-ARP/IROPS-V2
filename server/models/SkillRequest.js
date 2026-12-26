import mongoose from "mongoose";
const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  normalizedName: { type: String, required: true, index: true },
  category: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, trim: true, maxlength: 500, default: "" },
  justification: { type: String, trim: true, maxlength: 500, default: "" },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true },
  status: { type: String, enum: ["PENDING", "APPROVED", "REJECTED"], default: "PENDING", index: true },
  potentialMatches: [{ skill: { type: mongoose.Schema.Types.ObjectId, ref: "Skill" }, matchType: { type: String, enum: ["EXACT", "SIMILAR"] }, score: Number }],
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", default: null },
  reviewReason: { type: String, trim: true, maxlength: 500, default: "" },
  approvedSkill: { type: mongoose.Schema.Types.ObjectId, ref: "Skill", default: null },
}, { timestamps: true });
schema.index({ requestedBy: 1, normalizedName: 1, status: 1 });
export default mongoose.model("SkillRequest", schema);
