import mongoose from "mongoose";
const membershipSchema = new mongoose.Schema({
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Employee",
    required: true,
  },
  addedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Employee",
    required: true,
  },
  addedAt: { type: Date, default: Date.now },
  removedAt: { type: Date, default: null },
  status: { type: String, enum: ["ACTIVE", "REMOVED"], default: "ACTIVE" },
});
const temporaryTeamSchema = new mongoose.Schema(
  {
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    purpose: { type: String, trim: true, maxlength: 1000 },
    status: { type: String, enum: ["ACTIVE", "CLOSED"], default: "ACTIVE" },
    startDate: Date,
    endDate: Date,
    members: [membershipSchema],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
  },
  { timestamps: true },
);
temporaryTeamSchema.index({ task: 1, name: 1 }, { unique: true });
export default mongoose.model("TemporaryTeam", temporaryTeamSchema);
