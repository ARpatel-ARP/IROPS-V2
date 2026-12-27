import mongoose from "mongoose";

const organizationalTeamSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true, maxlength: 80 },
  department: { type: String, required: true, trim: true, maxlength: 80 },
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", default: null },
}, { timestamps: true });

export default mongoose.model("OrganizationalTeam", organizationalTeamSchema);
