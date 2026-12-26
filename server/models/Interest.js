import mongoose from "mongoose";
const decisionSchema = new mongoose.Schema(
  {
    stage: {
      type: String,
      enum: ["HOME_MANAGER", "TASK_MANAGER", "EMPLOYEE"],
      required: true,
    },
    decision: { type: String, required: true },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
    reason: { type: String, trim: true, maxlength: 500 },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);
const interestSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
    task: { type: mongoose.Schema.Types.ObjectId, ref: "Task", required: true },
    teamManager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
    managerStatus: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },
    managerRemarks: { type: String, trim: true, maxlength: 500 },
    taskManagerStatus: {
      type: String,
      enum: ["PENDING", "SELECTED", "DECLINED", "REMOVED", "COMPLETED", "CANCELLED"],
      default: "PENDING",
    },
    taskManagerRemarks: { type: String, trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: [
        "PENDING_MANAGER_APPROVAL",
        "PENDING_TASK_MANAGER_DECISION",
        "REJECTED_BY_MANAGER",
        "SELECTED",
        "DECLINED_BY_TASK_MANAGER",
        "REMOVED_FROM_TEAM",
        "COMPLETED",
        "CANCELLED_BY_TASK",
        "WITHDRAWN",
      ],
      default: "PENDING_MANAGER_APPROVAL",
    },
    employeeNote: { type: String, trim: true, maxlength: 1000 },
    decisionHistory: { type: [decisionSchema], default: [] },
  },
  { timestamps: true },
);
interestSchema.index({ employee: 1, task: 1 }, { unique: true });
export default mongoose.model("Interest", interestSchema);
