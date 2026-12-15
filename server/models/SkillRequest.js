import mongoose from "mongoose";

const skillRequestSchema = new mongoose.Schema(
{
name: {
type: String,
required: [true, "Skill name is required"],
trim: true,
minlength: 2,
maxlength: 100,
},

category: {
  type: String,
  required: [true, "Skill category is required"],
  trim: true,
  maxlength: 100,
},

description: {
  type: String,
  required: [true, "Skill description is required"],
  trim: true,
  maxlength: 500,
},

justification: {
  type: String,
  trim: true,
  maxlength: 500,
  default: "",
},

requestedBy: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Employee",
  required: true,
},

status: {
  type: String,
  enum: ["PENDING", "APPROVED", "REJECTED"],
  default: "PENDING",
},

potentialMatches: [
  {
    skill: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Skill",
    },
    matchType: {
      type: String,
      enum: ["EXACT", "ALIAS", "SIMILAR"],
    },
    score: {
      type: Number,
      min: 0,
      max: 100,
    },
  },
],

reviewedBy: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Employee",
  default: null,
},

reviewReason: {
  type: String,
  trim: true,
  maxlength: 500,
  default: "",
},

approvedSkill: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Skill",
  default: null,
},

},
{
timestamps: true,
}
);

skillRequestSchema.index({ requestedBy: 1, createdAt: -1 });
skillRequestSchema.index({ status: 1, createdAt: -1 });

const SkillRequest = mongoose.model("SkillRequest", skillRequestSchema);

export default SkillRequest;