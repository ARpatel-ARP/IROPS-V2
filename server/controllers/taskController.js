import mongoose from "mongoose";
import Task from "../models/Task.js";
import Skill from "../models/Skill.js";
import AuditLog from "../models/AuditLog.js";
import Interest from "../models/Interest.js";
import TemporaryTeam from "../models/TemporaryTeam.js";
import { getEmployeeAvailability } from "../utils/availability.js";
import { notify } from "../utils/notify.js";
const populate = (q) =>
  q
    .populate("createdBy", "employeeId name department team roles")
    .populate("requiredSkills.skill", "name category");
export const createTask = async (req, res) => {
  try {
    const {
      title,
      description,
      department,
      requiredSkills,
      teamSize,
      startDate,
      deadline,
      status = "OPEN",
      priority = "MEDIUM",
      objective,
      allocationHoursPerDay = 4,
      progress = 0,
    } = req.body;
    if (
      !title?.trim() ||
      !description?.trim() ||
      !department?.trim() ||
      !Array.isArray(requiredSkills) ||
      !requiredSkills.length ||
      !Number.isInteger(teamSize) ||
      teamSize < 1 ||
      teamSize > 100
    )
      return res
        .status(400)
        .json({
          success: false,
          message:
            "Title, description, department, required skills and valid team size are required.",
        });
    if (!req.employee.roles.includes("ADMIN") && department.trim().toLowerCase() !== String(req.employee.department || "").trim().toLowerCase())
      return res.status(403).json({ success: false, message: "You can create tasks only for your own department." });
    if (!["DRAFT", "OPEN"].includes(status))
      return res
        .status(400)
        .json({
          success: false,
          message: "New tasks may only be DRAFT or OPEN.",
        });
    if (!["LOW", "MEDIUM", "HIGH", "URGENT"].includes(priority))
      return res
        .status(400)
        .json({ success: false, message: "Invalid priority." });
    const seen = new Set();
    for (const r of requiredSkills) {
      if (
        !mongoose.isValidObjectId(r.skill) ||
        !Number.isInteger(r.minimumProficiency) ||
        r.minimumProficiency < 1 ||
        r.minimumProficiency > 5 ||
        seen.has(String(r.skill))
      )
        return res
          .status(400)
          .json({
            success: false,
            message:
              "Required skills must be unique with valid IDs and proficiency 1-5.",
          });
      seen.add(String(r.skill));
    }
    if ((await Skill.countDocuments({ _id: { $in: [...seen] } })) !== seen.size)
      return res
        .status(400)
        .json({ success: false, message: "A required skill does not exist." });
    const s = startDate ? new Date(startDate) : undefined,
      d = deadline ? new Date(deadline) : undefined;
    if ((s && isNaN(s)) || (d && isNaN(d)) || (s && d && d < s))
      return res
        .status(400)
        .json({
          success: false,
          message: "Invalid task dates; deadline must not precede start date.",
        });
    const task = await Task.create({
      title: title.trim(),
      description: description.trim(),
      objective,
      department: department.trim(),
      createdBy: req.employee._id,
      requiredSkills,
      teamSize,
      startDate: s,
      deadline: d,
      allocationHoursPerDay,
      progress,
      status,
      priority,
    });
    await AuditLog.create({
      actor: req.employee._id,
      action: "TASK_CREATED",
      entityType: "Task",
      entityId: task._id,
      details: { title: task.title },
    });
    res
      .status(201)
      .json({ success: true, data: await populate(Task.findById(task._id)) });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};
export const getTasks = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.employee.roles.includes("ADMIN")) { if (req.query.department) filter.department = new RegExp("^" + String(req.query.department).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$", "i"); } else { filter.department = new RegExp("^" + String(req.employee.department || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$", "i"); }
    if (req.query.priority) filter.priority = req.query.priority.toUpperCase();
    if (req.query.projectManager && mongoose.isValidObjectId(req.query.projectManager)) filter.createdBy = req.query.projectManager;
    if (req.query.search) {
      const term = String(req.query.search).trim();
      filter.$or = ["title", "department", "description", "objective"].map((key) => ({ [key]: { $regex: term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } }));
    }
    if (req.query.skill && mongoose.isValidObjectId(req.query.skill)) filter["requiredSkills.skill"] = req.query.skill;
    let data = await populate(Task.find(filter).sort({ createdAt: -1 }));
    if (req.query.proficiency) {
      const level = Number(req.query.proficiency);
      if (Number.isInteger(level) && level >= 1 && level <= 5) data = data.filter((task) => task.requiredSkills.some((item) => item.minimumProficiency <= level));
    }
    if (req.query.durationMin || req.query.durationMax) {
      data = data.filter((task) => {
        if (!task.startDate || !task.deadline) return false;
        const days = Math.ceil((new Date(task.deadline) - new Date(task.startDate)) / 86400000) + 1;
        return (!req.query.durationMin || days >= Number(req.query.durationMin)) && (!req.query.durationMax || days <= Number(req.query.durationMax));
      });
    }
    const priorityRank = { URGENT: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
    if (req.query.sort === "priority") data.sort((a, b) => priorityRank[b.priority] - priorityRank[a.priority] || new Date(a.deadline || 8640000000000000) - new Date(b.deadline || 8640000000000000));
    res.json({ success: true, count: data.length, data });
  } catch (e) {
    res.status(500).json({ success: false, message: "Failed to retrieve tasks." });
  }
};
export const getTaskById = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id))
    return res
      .status(400)
      .json({ success: false, message: "Invalid task ID." });
  const data = await populate(Task.findById(req.params.id));
  if (!data || (!req.employee.roles.includes("ADMIN") && String(data.department).toLowerCase() !== String(req.employee.department || "").toLowerCase()))
    return res.status(404).json({ success: false, message: "Task not found." });
  res.json({ success: true, data });
};
export const updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task)
      return res
        .status(404)
        .json({ success: false, message: "Task not found." });
    if (!req.employee.roles.includes("ADMIN") && String(task.department).toLowerCase() !== String(req.employee.department || "").toLowerCase())
      return res.status(404).json({ success: false, message: "Task not found." });
    if (
      !req.employee.roles.includes("ADMIN") &&
      !task.createdBy.equals(req.employee._id)
    )
      return res
        .status(403)
        .json({
          success: false,
          message: "Only the task manager or admin can update this task.",
        });
    const allowed = [
      "title",
      "description",
      "objective",
      "department",
      "requiredSkills",
      "teamSize",
      "startDate",
      "deadline",
      "priority",
      "status",
      "allocationHoursPerDay",
      "progress",
    ];
    if (!req.employee.roles.includes("ADMIN") && req.body.department !== undefined && String(req.body.department).trim().toLowerCase() !== String(task.department).toLowerCase())
      return res.status(403).json({ success: false, message: "You cannot move a task into another department." });
    for (const k of allowed)
      if (req.body[k] !== undefined) task[k] = req.body[k];
    if (task.deadline && task.startDate && task.deadline < task.startDate)
      return res
        .status(400)
        .json({
          success: false,
          message: "Deadline cannot precede start date.",
        });
    if (task.progress < 0 || task.progress > 100 || !Number.isFinite(Number(task.progress))) return res.status(400).json({ success: false, message: "Progress must be between 0 and 100." });
    if (task.allocationHoursPerDay < 0.5 || task.allocationHoursPerDay > 8) return res.status(400).json({ success: false, message: "Daily allocation must be between 0.5 and 8 hours." });
    if (task.status === "COMPLETED" || task.progress === 100) { task.status = "COMPLETED"; task.progress = 100; }
    else if (task.status === "OPEN" && task.progress > 0) task.status = "IN_PROGRESS";
    const selectedInterests = await Interest.find({ task: task._id, status: "SELECTED" }).select("employee");
    const closingTask = ["COMPLETED", "CANCELLED"].includes(task.status);
    if (!closingTask && task.teamSize < selectedInterests.length) return res.status(409).json({ success: false, message: `Team capacity cannot be reduced below the ${selectedInterests.length} already-selected employees.` });
    if (!closingTask && ["startDate", "deadline", "allocationHoursPerDay"].some((key) => req.body[key] !== undefined)) {
      for (const assignment of selectedInterests) {
        const availability = await getEmployeeAvailability(assignment.employee, task);
        if (availability.conflict) return res.status(409).json({ success: false, message: `This update would overbook an assigned employee. ${availability.assignedHours}h/day are already allocated and the updated task requires ${availability.requestedHours}h/day.`, availability });
      }
    }
    if (task.status === "OPEN" && task.requiredSkills.length === 0)
      return res
        .status(400)
        .json({
          success: false,
          message: "Open tasks need at least one skill.",
        });
    await task.save();
    if (["COMPLETED", "CANCELLED"].includes(task.status)) {
      await TemporaryTeam.updateMany({ task: task._id, status: "ACTIVE" }, { $set: { status: "CLOSED" } });
      const assignments = await Interest.find({ task: task._id, status: "SELECTED" });
      for (const assignment of assignments) {
        const completed = task.status === "COMPLETED";
        assignment.status = completed ? "COMPLETED" : "CANCELLED_BY_TASK";
        assignment.taskManagerStatus = completed ? "COMPLETED" : "CANCELLED";
        assignment.decisionHistory.push({ stage: "TASK_MANAGER", decision: completed ? "TASK_COMPLETED" : "TASK_CANCELLED", actor: req.employee._id });
        await assignment.save();
        await notify({ recipient: assignment.employee, actor: req.employee._id, type: completed ? "TASK_COMPLETED" : "TASK_CANCELLED", title: completed ? "Task completed" : "Task cancelled", message: completed ? `${task.title} has been marked completed.` : `${task.title} has been cancelled. Your task allocation has been released.`, entityType: "Task", entityId: task._id });
      }
    }
    await AuditLog.create({
      actor: req.employee._id,
      action: "TASK_UPDATED",
      entityType: "Task",
      entityId: task._id,
      details: { fields: Object.keys(req.body) },
    });
    res.json({ success: true, data: await populate(Task.findById(task._id)) });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};
