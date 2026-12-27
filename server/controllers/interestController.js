import mongoose from "mongoose";
import Interest from "../models/Interest.js";
import Task from "../models/Task.js";
import Employee from "../models/Employee.js";
import AuditLog from "../models/AuditLog.js";
import TemporaryTeam from "../models/TemporaryTeam.js";
import { getEmployeeAvailability } from "../utils/availability.js";
import { notify } from "../utils/notify.js";
const fill = (q) =>
  q
    .populate(
      "employee",
      "employeeId name email department team jobTitle skills",
    )
    .populate(
      "task",
      "title department status createdBy requiredSkills teamSize startDate deadline allocationHoursPerDay progress",
    )
    .populate("teamManager", "name employeeId")
    .populate("decisionHistory.actor", "name employeeId");
export const createInterest = async (req, res) => {
  try {
    const { taskId, employeeNote = "" } = req.body;
    if (!mongoose.isValidObjectId(taskId))
      return res
        .status(400)
        .json({ success: false, message: "Valid taskId is required." });
    const task = await Task.findById(taskId);
    if (!task)
      return res
        .status(404)
        .json({ success: false, message: "Task not found." });
    if (String(task.department || "").trim().toLowerCase() !== String(req.employee.department || "").trim().toLowerCase())
      return res.status(403).json({ success: false, message: "You can express interest only in tasks from your own department." });
    if (!["OPEN", "IN_PROGRESS"].includes(task.status))
      return res
        .status(400)
        .json({ success: false, message: "Only open tasks accept interest." });
    if (task.createdBy.equals(req.employee._id))
      return res
        .status(400)
        .json({
          success: false,
          message: "You cannot apply to your own task.",
        });
    if (!req.employee.teamManager)
      return res
        .status(400)
        .json({ success: false, message: "No home manager is assigned." });
    const manager = await Employee.findOne({
      _id: req.employee.teamManager,
      isActive: true,
      roles: "TEAM_MANAGER",
      department: req.employee.department,
      team: req.employee.team,
    });
    if (!manager)
      return res
        .status(400)
        .json({
          success: false,
          message: "Assigned home manager is unavailable.",
        });
    let doc = await Interest.findOne({ employee: req.employee._id, task: task._id });
    const isReapply = !!doc;
    if (doc && doc.status !== "WITHDRAWN" && doc.status !== "REJECTED_BY_MANAGER" && doc.status !== "DECLINED_BY_TASK_MANAGER" && doc.status !== "REMOVED_FROM_TEAM") {
      return res.status(409).json({ success: false, message: "You already have an active request for this task." });
    }
    if (doc) {
      doc.teamManager = manager._id;
      doc.managerStatus = "PENDING";
      doc.managerRemarks = "";
      doc.taskManagerStatus = "PENDING";
      doc.taskManagerRemarks = "";
      doc.status = "PENDING_MANAGER_APPROVAL";
      doc.employeeNote = employeeNote;
      doc.decisionHistory.push({ stage: "EMPLOYEE", decision: "REAPPLIED", actor: req.employee._id });
      await doc.save();
    } else {
      doc = await Interest.create({ employee: req.employee._id, task: task._id, teamManager: manager._id, employeeNote });
    }
    await AuditLog.create({ actor: req.employee._id, action: isReapply ? "INTEREST_REAPPLIED" : "INTEREST_SUBMITTED", entityType: "Interest", entityId: doc._id });
    await notify({ recipient: manager._id, actor: req.employee._id, type: "INTEREST_SUBMITTED", title: "Employee interest received", message: `${req.employee.name} has expressed interest in ${task.title}.`, entityType: "Interest", entityId: doc._id });
    res.status(isReapply ? 200 : 201).json({ success: true, message: isReapply ? "Interest re-submitted for home-manager review." : "Interest submitted for home-manager review.", data: doc });
  } catch (e) {
    res
      .status(e.code === 11000 ? 409 : 400)
      .json({
        success: false,
        message:
          e.code === 11000
            ? "You have already expressed interest in this task."
            : e.message,
      });
  }
};
export const getMyInterests = async (req, res) => {
  const data = await fill(
    Interest.find({ employee: req.employee._id }).sort({ createdAt: -1 }),
  );
  res.json({ success: true, count: data.length, data });
};
export const getManagerQueue = async (req, res) => {
  const filter = req.employee.roles.includes("ADMIN") ? { managerStatus: "PENDING", status: "PENDING_MANAGER_APPROVAL" } : { teamManager: req.employee._id, managerStatus: "PENDING", status: "PENDING_MANAGER_APPROVAL" };
  const data = await fill(Interest.find(filter).sort({ createdAt: 1 }));
  const enriched = await Promise.all(data.map(async (item) => {
    const availability = await getEmployeeAvailability(item.employee._id, item.task);
    return { ...item.toObject(), availability };
  }));
  res.json({ success: true, count: enriched.length, data: enriched });
};
export const reviewByHomeManager = async (req, res) => {
  try {
    const { decision, reason = "" } = req.body;
    if (!["APPROVE", "REJECT"].includes(decision))
      return res
        .status(400)
        .json({
          success: false,
          message: "Decision must be APPROVE or REJECT.",
        });
    if (decision === "REJECT" && !reason.trim())
      return res
        .status(400)
        .json({ success: false, message: "A rejection reason is required." });
    const doc = await Interest.findById(req.params.id);
    if (!doc)
      return res
        .status(404)
        .json({ success: false, message: "Interest request not found." });
    if (
      !doc.teamManager.equals(req.employee._id) &&
      !req.employee.roles.includes("ADMIN")
    )
      return res
        .status(403)
        .json({
          success: false,
          message:
            "Only the employee's assigned home manager can review this request.",
        });
    if (doc.status !== "PENDING_MANAGER_APPROVAL")
      return res.status(409).json({ success: false, message: "This request is no longer awaiting home-manager review." });
    const requestedTask = await Task.findById(doc.task).select("status");
    if (!requestedTask || !["OPEN", "IN_PROGRESS"].includes(requestedTask.status)) return res.status(409).json({ success: false, message: "This task is closed and no longer accepts approvals." });
    doc.managerStatus = decision === "APPROVE" ? "APPROVED" : "REJECTED";
    doc.managerRemarks = reason.trim();
    doc.status =
      decision === "APPROVE"
        ? "PENDING_TASK_MANAGER_DECISION"
        : "REJECTED_BY_MANAGER";
    doc.decisionHistory.push({
      stage: "HOME_MANAGER",
      decision,
      actor: req.employee._id,
      reason,
    });
    await doc.save();
    await AuditLog.create({ actor: req.employee._id, action: `HOME_MANAGER_${decision}`, entityType: "Interest", entityId: doc._id, reason });
    const task = await Task.findById(doc.task).select("title createdBy");
    await notify({ recipient: decision === "APPROVE" ? task?.createdBy : doc.employee, actor: req.employee._id, type: `HOME_MANAGER_${decision}`, title: decision === "APPROVE" ? "Candidate approved" : "Interest request declined", message: decision === "APPROVE" ? `A home manager approved an employee for ${task?.title || "your task"}.` : `Your interest request was declined. ${reason}`, entityType: "Interest", entityId: doc._id });
    res.json({ success: true, data: await fill(Interest.findById(doc._id)) });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};
export const getTaskManagerQueue = async (req, res) => {
  const tasks = await Task.find(
    req.employee.roles.includes("ADMIN") ? {} : { createdBy: req.employee._id },
  ).select("_id");
  const data = await fill(
    Interest.find({ task: { $in: tasks.map((t) => t._id) }, status: "PENDING_TASK_MANAGER_DECISION" }).sort({ createdAt: 1 }),
  );
  const enriched = await Promise.all(data.map(async (item) => ({ ...item.toObject(), availability: await getEmployeeAvailability(item.employee._id, item.task) })));
  res.json({ success: true, count: enriched.length, data: enriched });
};
export const decideByTaskManager = async (req, res) => {
  try {
    const { decision, reason = "" } = req.body;
    if (!["ACCEPT", "DECLINE"].includes(decision))
      return res
        .status(400)
        .json({
          success: false,
          message: "Decision must be ACCEPT or DECLINE.",
        });
    if (decision === "DECLINE" && !reason.trim())
      return res
        .status(400)
        .json({ success: false, message: "A decline reason is required." });
    const doc = await Interest.findById(req.params.id).populate("task");
    if (!doc)
      return res
        .status(404)
        .json({ success: false, message: "Interest request not found." });
    if (
      !doc.task.createdBy.equals(req.employee._id) &&
      !req.employee.roles.includes("ADMIN")
    )
      return res
        .status(403)
        .json({
          success: false,
          message: "Only this task's task manager can decide.",
        });
    if (String(doc.employee.department || "").trim().toLowerCase() !== String(doc.task.department || "").trim().toLowerCase())
      return res.status(403).json({ success: false, message: "Employees can only be assigned to tasks within their own department." });
    if (
      doc.status !== "PENDING_TASK_MANAGER_DECISION" ||
      doc.managerStatus !== "APPROVED"
    )
      return res
        .status(409)
        .json({
          success: false,
          message:
            "Home-manager approval is required before task-manager decision.",
        });
    if (doc.task.status !== "OPEN" && doc.task.status !== "IN_PROGRESS")
      return res
        .status(409)
        .json({ success: false, message: "Task is closed to decisions." });
    if (decision === "ACCEPT") {
      const selectedCount = await Interest.countDocuments({ task: doc.task._id, status: "SELECTED", _id: { $ne: doc._id } });
      if (selectedCount >= doc.task.teamSize) return res.status(409).json({ success: false, message: "The task has reached its team capacity." });
      const availability = await getEmployeeAvailability(doc.employee, doc.task);
      if (availability.conflict) return res.status(409).json({ success: false, message: `Scheduling conflict: this employee has ${availability.assignedHours}h/day already allocated during these dates. Only ${availability.remainingHours}h/day remain; this task requires ${availability.requestedHours}h/day.`, availability });
    }
    doc.taskManagerStatus = decision === "ACCEPT" ? "SELECTED" : "DECLINED";
    doc.taskManagerRemarks = reason.trim();
    doc.status = decision === "ACCEPT" ? "SELECTED" : "DECLINED_BY_TASK_MANAGER";
    doc.decisionHistory.push({
      stage: "TASK_MANAGER",
      decision,
      actor: req.employee._id,
      reason,
    });
    await doc.save();
    if (decision === "ACCEPT") {
      const autoTeamName = `${String(doc.task.title || "Task").slice(0, 110)} Team`;
      let team = await TemporaryTeam.findOne({ task: doc.task._id, name: autoTeamName });
      if (!team) {
        try {
          team = await TemporaryTeam.create({ task: doc.task._id, name: autoTeamName, purpose: "Automatically maintained from approved task assignments.", startDate: doc.task.startDate, endDate: doc.task.deadline, createdBy: doc.task.createdBy });
        } catch (createError) {
          if (createError.code !== 11000) throw createError;
          team = await TemporaryTeam.findOne({ task: doc.task._id, name: autoTeamName });
          if (!team) throw createError;
        }
      }
      if (team.status !== "ACTIVE") team.status = "ACTIVE";
      if (!team.members.some((m) => m.employee.equals(doc.employee) && m.status === "ACTIVE")) team.members.push({ employee: doc.employee, addedBy: req.employee._id });
      await team.save();
      if (doc.task.status === "OPEN") { doc.task.status = "IN_PROGRESS"; await doc.task.save(); }
      await AuditLog.create({ actor: req.employee._id, action: "TASK_ASSIGNMENT_SYNCED_TO_TEAM", entityType: "TemporaryTeam", entityId: team._id, details: { taskId: doc.task._id, employeeId: doc.employee } });
    }
    await AuditLog.create({ actor: req.employee._id, action: `TASK_MANAGER_${decision}`, entityType: "Interest", entityId: doc._id, reason });
    await notify({ recipient: doc.employee, actor: req.employee._id, type: `TASK_MANAGER_${decision}`, title: decision === "ACCEPT" ? "You were selected for a task" : "Task application update", message: decision === "ACCEPT" ? `You have been selected for ${doc.task.title} and added to its temporary team.` : `Your application for ${doc.task.title} was declined. ${reason}`, entityType: "Interest", entityId: doc._id });
    res.json({ success: true, data: await fill(Interest.findById(doc._id)) });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};
export const withdrawInterest = async (req, res) => {
  const doc = await Interest.findById(req.params.id);
  if (!doc)
    return res
      .status(404)
      .json({ success: false, message: "Request not found." });
  if (!doc.employee.equals(req.employee._id))
    return res
      .status(403)
      .json({
        success: false,
        message: "You can withdraw only your own request.",
      });
  if (
    ![
      "PENDING_MANAGER_APPROVAL",
      "PENDING_TASK_MANAGER_DECISION",
      "SELECTED",
    ].includes(doc.status)
  )
    return res
      .status(409)
      .json({ success: false, message: "This request cannot be withdrawn." });
  doc.status = "WITHDRAWN";
  if (doc.taskManagerStatus === "SELECTED") {
    const teams = await TemporaryTeam.find({ task: doc.task });
    for (const team of teams) {
      const membership = team.members.find((m) => m.employee.equals(doc.employee) && m.status === "ACTIVE");
      if (membership) { membership.status = "REMOVED"; membership.removedAt = new Date(); await team.save(); }
    }
  }
  doc.decisionHistory.push({
    stage: "EMPLOYEE",
    decision: "WITHDRAWN",
    actor: req.employee._id,
  });
  await doc.save();
  await AuditLog.create({
    actor: req.employee._id,
    action: "INTEREST_WITHDRAWN",
    entityType: "Interest",
    entityId: doc._id,
  });
  res.json({ success: true, data: doc });
};
export const getAllInterests = async (req, res) => {
  const data = await fill(Interest.find().sort({ createdAt: -1 }));
  res.json({ success: true, count: data.length, data });
};

export const getSelectedCandidates = async (req, res) => {
  const tasks = await Task.find(
    req.employee.roles.includes("ADMIN") ? {} : { createdBy: req.employee._id },
  ).select("_id");
  const data = await fill(
    Interest.find({ task: { $in: tasks.map((t) => t._id) }, status: "SELECTED" }).sort({ updatedAt: -1 }),
  );
  res.json({ success: true, count: data.length, data });
};
