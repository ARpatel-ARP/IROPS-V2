import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Employee from "../models/Employee.js";
import AuditLog from "../models/AuditLog.js";
import mongoose from "mongoose";

const ELEVATED_ROLES = ["TEAM_MANAGER", "TASK_MANAGER"];
const validEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export const registerEmployee = async (req, res) => {
  try {
    const {
      employeeId,
      name,
      email,
      password,
      department,
      team,
      jobTitle,
      requestedRoles = [],
    } = req.body;

    if (
      ![employeeId, name, email, password, department, team, jobTitle].every(
        (v) => typeof v === "string" && v.trim(),
      )
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message:
            "Employee ID, name, email, password, department, team and job title are required.",
        });
    }
    if (!validEmail(email.trim()))
      return res
        .status(400)
        .json({ success: false, message: "Enter a valid email address." });
    if (password.length < 8)
      return res
        .status(400)
        .json({
          success: false,
          message: "Password must contain at least 8 characters.",
        });
    if (
      !Array.isArray(requestedRoles) ||
      requestedRoles.some((role) => !ELEVATED_ROLES.includes(role)) ||
      new Set(requestedRoles).size !== requestedRoles.length
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message:
            "Requested roles may only contain unique TEAM_MANAGER and/or TASK_MANAGER values. ADMIN cannot be requested.",
        });
    }

    const emailNormalized = email.trim().toLowerCase();
    const employeeIdNormalized = employeeId.trim();
    const existing = await Employee.findOne({
      $or: [{ email: emailNormalized }, { employeeId: employeeIdNormalized }],
    }).select("email employeeId");
    if (existing)
      return res
        .status(409)
        .json({
          success: false,
          message:
            existing.email === emailNormalized
              ? "An account with this email already exists."
              : "This employee ID is already registered.",
        });

    const passwordHash = await bcrypt.hash(password, 12);
    const employee = await Employee.create({
      employeeId: employeeIdNormalized,
      name: name.trim(),
      email: emailNormalized,
      passwordHash,
      department: department.trim(),
      team: team.trim(),
      jobTitle: jobTitle.trim(),
      roles: ["EMPLOYEE"],
      pendingRoleRequests: requestedRoles,
      isActive: true,
    });

    await AuditLog.create({
      actor: employee._id,
      action: "EMPLOYEE_SELF_REGISTERED",
      entityType: "Employee",
      entityId: employee._id,
      details: { requestedRoles },
    });

    return res.status(201).json({
      success: true,
      message: requestedRoles.length
        ? "Account created with EMPLOYEE access. Your elevated role request is pending administrator review."
        : "Account created successfully. You can now log in with EMPLOYEE access.",
      employee: {
        _id: employee._id,
        employeeId: employee.employeeId,
        name: employee.name,
        email: employee.email,
        department: employee.department,
        team: employee.team,
        jobTitle: employee.jobTitle,
        roles: employee.roles,
        pendingRoleRequests: employee.pendingRoleRequests,
      },
    });
  } catch (error) {
    if (error.code === 11000)
      return res
        .status(409)
        .json({
          success: false,
          message: "Employee ID or email is already registered.",
        });
    console.error("Registration error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Registration failed." });
  }
};

export const loginEmployee = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    )
      return res
        .status(400)
        .json({ success: false, message: "Email and password are required." });
    if (!process.env.JWT_SECRET)
      return res
        .status(500)
        .json({ success: false, message: "JWT_SECRET is not configured." });
    const employee = await Employee.findOne({
      email: email.trim().toLowerCase(),
      isActive: true,
    }).select("+passwordHash");
    if (
      !employee?.passwordHash ||
      !(await bcrypt.compare(password, employee.passwordHash))
    )
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password." });
    const token = jwt.sign({ id: employee._id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    });
    return res.json({
      success: true,
      message: "Login successful.",
      token,
      employee: {
        _id: employee._id,
        employeeId: employee.employeeId,
        name: employee.name,
        email: employee.email,
        department: employee.department,
        team: employee.team,
        jobTitle: employee.jobTitle,
        teamManager: employee.teamManager,
        roles: employee.roles,
        pendingRoleRequests: employee.pendingRoleRequests || [],
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ success: false, message: "Login failed." });
  }
};

export const getPendingRoleRequests = async (req, res) => {
  const employees = await Employee.find({
    pendingRoleRequests: { $exists: true, $ne: [] },
  })
    .select(
      "employeeId name email department team jobTitle roles pendingRoleRequests createdAt",
    )
    .sort({ createdAt: 1 });
  return res.json({ success: true, count: employees.length, data: employees });
};

export const reviewRoleRequest = async (req, res) => {
  try {
    const { decision, roles, reason = "" } = req.body;
    if (!mongoose.isValidObjectId(req.params.employeeId))
      return res
        .status(400)
        .json({ success: false, message: "Invalid employee ID." });
    if (!["APPROVE", "REJECT"].includes(decision))
      return res
        .status(400)
        .json({
          success: false,
          message: "Decision must be APPROVE or REJECT.",
        });
    const employee = await Employee.findById(req.params.employeeId);
    if (!employee)
      return res
        .status(404)
        .json({ success: false, message: "Employee not found." });
    const pending = employee.pendingRoleRequests || [];
    if (!pending.length)
      return res
        .status(409)
        .json({
          success: false,
          message: "This employee has no pending elevated-role request.",
        });
    const reviewedRoles = roles === undefined ? pending : roles;
    if (
      !Array.isArray(reviewedRoles) ||
      !reviewedRoles.length ||
      reviewedRoles.some((role) => !pending.includes(role)) ||
      new Set(reviewedRoles).size !== reviewedRoles.length
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message:
            "roles must be a non-empty subset of this employee's pending role requests.",
        });
    }
    if (decision === "APPROVE") {
      employee.roles = [
        ...new Set([...(employee.roles || []), ...reviewedRoles]),
      ];
    }
    employee.pendingRoleRequests = pending.filter(
      (role) => !reviewedRoles.includes(role),
    );
    await employee.save();
    await AuditLog.create({
      actor: req.employee._id,
      action: `ROLE_REQUEST_${decision}`,
      entityType: "Employee",
      entityId: employee._id,
      reason: reason.trim(),
      details: {
        roles: reviewedRoles,
        remainingPendingRoles: employee.pendingRoleRequests,
      },
    });
    return res.json({
      success: true,
      message:
        decision === "APPROVE"
          ? "Requested role(s) approved."
          : "Requested role(s) rejected.",
      employee: {
        _id: employee._id,
        employeeId: employee.employeeId,
        name: employee.name,
        email: employee.email,
        roles: employee.roles,
        pendingRoleRequests: employee.pendingRoleRequests,
      },
    });
  } catch (error) {
    console.error("Role request review error:", error);
    return res
      .status(400)
      .json({
        success: false,
        message: error.message || "Could not review role request.",
      });
  }
};
