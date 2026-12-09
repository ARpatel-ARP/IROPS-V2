import mongoose from "mongoose";
import Task from "../models/Task.js";
import Skill from "../models/Skill.js";
import Employee from "../models/Employee.js";
import AuditLog from "../models/AuditLog.js";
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
    if (req.query.department) filter.department = req.query.department;
    if (req.query.search)
      filter.title = { $regex: req.query.search, $options: "i" };
    const data = await populate(Task.find(filter).sort({ createdAt: -1 }));
    res.json({ success: true, count: data.length, data });
  } catch (e) {
    res
      .status(500)
      .json({ success: false, message: "Failed to retrieve tasks." });
  }
};
export const getTaskById = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id))
    return res
      .status(400)
      .json({ success: false, message: "Invalid task ID." });
  const data = await populate(Task.findById(req.params.id));
  if (!data)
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
    ];
    for (const k of allowed)
      if (req.body[k] !== undefined) task[k] = req.body[k];
    if (task.deadline && task.startDate && task.deadline < task.startDate)
      return res
        .status(400)
        .json({
          success: false,
          message: "Deadline cannot precede start date.",
        });
    if (task.status === "OPEN" && task.requiredSkills.length === 0)
      return res
        .status(400)
        .json({
          success: false,
          message: "Open tasks need at least one skill.",
        });
    await task.save();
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
