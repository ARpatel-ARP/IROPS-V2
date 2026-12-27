import OrganizationalTeam from "../models/OrganizationalTeam.js";
import Employee from "../models/Employee.js";

export const getOrganizationalTeams = async (req, res) => {
  try {
    const teams = await OrganizationalTeam.find().sort({ name: 1 });
    res.json({ success: true, count: teams.length, data: teams });
  } catch (error) {
    res.status(500).json({ success: false, message: "Could not retrieve organisational teams." });
  }
};

export const createOrganizationalTeam = async (req, res) => {
  try {
    const name = String(req.body.name || "").trim().replace(/\s+/g, " ");
    const department = String(req.body.department || "").trim().replace(/\s+/g, " ");
    if (!name || !department) return res.status(400).json({ success: false, message: "Both department and team name are required." });
    const existing = await OrganizationalTeam.findOne({ name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } });
    if (existing) {
      if (existing.department && existing.department.toLowerCase() !== department.toLowerCase()) {
        return res.status(409).json({ success: false, message: `This team already belongs to ${existing.department}.` });
      }
      existing.department = department;
      existing.isActive = true;
      await existing.save();
      return res.status(200).json({ success: true, message: "Organisational team updated/reactivated with its department.", data: existing });
    }
    const team = await OrganizationalTeam.create({ name, department, createdBy: req.employee._id });
    res.status(201).json({ success: true, message: "Organisational team created.", data: team });
  } catch (error) {
    res.status(error.code === 11000 ? 409 : 400).json({ success: false, message: error.message });
  }
};

export const deactivateOrganizationalTeam = async (req, res) => {
  try {
    const team = await OrganizationalTeam.findById(req.params.id);
    if (!team) return res.status(404).json({ success: false, message: "Organisational team not found." });
    const employeeCount = await Employee.countDocuments({ team: team.name, isActive: true });
    if (employeeCount) return res.status(409).json({ success: false, message: `Cannot deactivate: ${employeeCount} active employee(s) still belong to this team.` });
    team.isActive = false;
    await team.save();
    res.json({ success: true, data: team });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
