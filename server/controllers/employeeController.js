import mongoose from "mongoose";
import Employee from "../models/Employee.js";
import Skill from "../models/Skill.js";
import OrganizationalTeam from "../models/OrganizationalTeam.js";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { getEmployeeAvailability } from "../utils/availability.js";

export const createEmployee = async (req, res) => {
  try {
    const {
      employeeId,
      name,
      email,
      password,
      department,
      team,
      jobTitle,
      skills = [],
      roles = ["EMPLOYEE"],
      teamManager,
    } = req.body;

    // Validate required fields
    if (
      ![employeeId, name, email, department, team, jobTitle, password].every(
        (v) => typeof v === "string" && v.trim(),
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "All employee details, including password, are required.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    // Validate roles and skills
    if (
      !Array.isArray(skills) ||
      !Array.isArray(roles) ||
      !roles.length ||
      !roles.every((r) =>
        ["EMPLOYEE", "TEAM_MANAGER", "TASK_MANAGER", "ADMIN"].includes(r),
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid skills or roles.",
      });
    }

    const organizationalTeam = await OrganizationalTeam.findOne({ name: team.trim(), isActive: true });
    if (!organizationalTeam) return res.status(400).json({ success: false, message: "Select a valid active organisational team from the catalogue." });

    if (roles.includes("TEAM_MANAGER")) {
      const existingManager = await Employee.findOne({ team: team.trim(), roles: "TEAM_MANAGER", isActive: true });
      if (existingManager) return res.status(409).json({ success: false, message: `A Home Manager is already assigned to ${team}: ${existingManager.name} (${existingManager.employeeId}).` });
    }

    // Validate assigned manager
    if (teamManager && !mongoose.isValidObjectId(teamManager)) {
      return res.status(400).json({
        success: false,
        message: "Invalid team manager ID.",
      });
    }

    if (teamManager) {
      const manager = await Employee.findOne({
        _id: teamManager,
        roles: "TEAM_MANAGER",
        team: team.trim(),
        isActive: true,
      });

      if (!manager) {
        return res.status(400).json({
          success: false,
          message: "Assigned manager must be an active team manager.",
        });
      }
    }

    // Validate skills
    for (const x of skills) {
      if (
        !mongoose.isValidObjectId(x.skill) ||
        !Number.isInteger(x.proficiency) ||
        x.proficiency < 1 ||
        x.proficiency > 5
      ) {
        return res.status(400).json({
          success: false,
          message: "Each skill needs a valid ID and proficiency 1-5.",
        });
      }
    }

    if (skills.length) {
      const count = await Skill.countDocuments({
        _id: { $in: skills.map((x) => x.skill) },
      });

      if (count !== new Set(skills.map((x) => String(x.skill))).size) {
        return res.status(400).json({
          success: false,
          message: "Invalid or duplicate skill references.",
        });
      }
    }

    // Hash the password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create employee
    const employee = await Employee.create({
      employeeId: employeeId.trim(),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
      department: department.trim(),
      team: team.trim(),
      jobTitle: jobTitle.trim(),
      skills,
      roles,
      teamManager: teamManager || null,
    });

    // Never return passwordHash
    const employeeData = employee.toObject();
    delete employeeData.passwordHash;

    res.status(201).json({
      success: true,
      message: "Employee created successfully.",
      data: employeeData,
    });
  } catch (e) {
    res.status(e.code === 11000 ? 409 : 400).json({
      success: false,
      message: e.message,
    });
  }
};
export const getEmployees = async (req, res) => {
  try {
    const { search, team, department, active } = req.query;
    const filter = {};
    if (team) filter.team = team;
    if (department) filter.department = department;
    if (active !== undefined) filter.isActive = active !== "false";
    if (search)
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { employeeId: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    const data = await Employee.find(filter)
      .select("-passwordHash")
      .populate("skills.skill", "name category")
      .populate("teamManager", "name employeeId")
      .sort({ name: 1 });
    res.json({ success: true, count: data.length, data });
  } catch (e) {
    res
      .status(500)
      .json({ success: false, message: "Failed to retrieve employees." });
  }
};
export const getEmployeeById = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id))
    return res
      .status(400)
      .json({ success: false, message: "Invalid employee ID." });
  const data = await Employee.findById(req.params.id)
    .select("-passwordHash")
    .populate("skills.skill", "name category")
    .populate("teamManager", "name employeeId");
  if (!data)
    return res
      .status(404)
      .json({ success: false, message: "Employee not found." });
  res.json({ success: true, data });
};
export const updateEmployeeSkills = async (req, res) => {
  try {
    const { skills } = req.body;
    if (!Array.isArray(skills))
      return res
        .status(400)
        .json({ success: false, message: "Skills must be an array." });
    const ids = skills.map((x) => x.skill);
    if (
      skills.some(
        (x) =>
          !mongoose.isValidObjectId(x.skill) ||
          !Number.isInteger(x.proficiency) ||
          x.proficiency < 1 ||
          x.proficiency > 5,
      ) ||
      new Set(ids.map(String)).size !== ids.length
    )
      return res
        .status(400)
        .json({
          success: false,
          message: "Skills must be unique with valid IDs and proficiency 1-5.",
        });
    if ((await Skill.countDocuments({ _id: { $in: ids } })) !== ids.length)
      return res
        .status(400)
        .json({ success: false, message: "One or more skills do not exist." });
    const target = req.params.id;
    if (
      req.employee._id.toString() !== target &&
      !req.employee.roles.includes("ADMIN")
    )
      return res
        .status(403)
        .json({
          success: false,
          message: "You can update only your own skills.",
        });
    const employee = await Employee.findByIdAndUpdate(
      target,
      { $set: { skills } },
      { new: true, runValidators: true },
    )
      .select("-passwordHash")
      .populate("skills.skill", "name category");
    if (!employee)
      return res
        .status(404)
        .json({ success: false, message: "Employee not found." });
    res.json({ success: true, message: "Skills updated.", data: employee });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};
export const updateEmployee = async (req, res) => {
  try {
    const allowed = [
      "name",
      "department",
      "team",
      "jobTitle",
      "teamManager",
      "roles",
      "isActive",
    ];
    const update = {};
    for (const k of allowed)
      if (req.body[k] !== undefined) update[k] = req.body[k];
    if (update.team !== undefined) {
      if (typeof update.team !== "string" || !update.team.trim() ||
          !(await OrganizationalTeam.exists({ name: update.team.trim(), isActive: true }))) {
        return res.status(400).json({ success: false, message: "Select a valid active organisational team." });
      }
      update.team = update.team.trim();
    }
    if (update.roles && update.roles.includes("TEAM_MANAGER")) {
      const target = await Employee.findById(req.params.id).select("team");
      const targetTeam = update.team || target?.team;
      const existingManager = await Employee.findOne({
        _id: { $ne: req.params.id }, team: targetTeam, roles: "TEAM_MANAGER", isActive: true
      });
      if (existingManager) return res.status(409).json({ success: false, message: `A Home Manager is already assigned to ${targetTeam}: ${existingManager.name} (${existingManager.employeeId}).` });
    }
    if (
      update.roles &&
      (!Array.isArray(update.roles) ||
        !update.roles.every((r) =>
          ["EMPLOYEE", "TEAM_MANAGER", "TASK_MANAGER", "ADMIN"].includes(r),
        ))
    )
      return res
        .status(400)
        .json({ success: false, message: "Invalid roles." });
    const doc = await Employee.findByIdAndUpdate(
      req.params.id,
      { $set: update },
      { new: true, runValidators: true },
    ).select("-passwordHash");
    if (!doc)
      return res
        .status(404)
        .json({ success: false, message: "Employee not found." });
    res.json({ success: true, data: doc });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};

export const getMyAvailability = async (req, res) => {
  try {
    const today = new Date();
    const availability = await getEmployeeAvailability(req.employee._id, { startDate: today, deadline: today, allocationHoursPerDay: 0 });
    res.json({ success: true, data: { ...availability, conflict: false } });
  } catch (e) {
    res.status(500).json({ success: false, message: "Could not calculate employee availability." });
  }
};
