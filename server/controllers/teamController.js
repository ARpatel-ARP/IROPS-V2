import mongoose from "mongoose";
import TemporaryTeam from "../models/TemporaryTeam.js";
import Interest from "../models/Interest.js";
import Task from "../models/Task.js";
import AuditLog from "../models/AuditLog.js";
import { notify } from "../utils/notify.js";
const fill = (q) =>
  q
    .populate("task", "title status createdBy teamSize")
    .populate("createdBy", "name employeeId")
    .populate("members.employee", "name employeeId team department jobTitle")
    .populate("members.addedBy", "name employeeId");
const canManage = async (taskId, user) => {
  const task = await Task.findById(taskId);
  return task &&
    (user.roles.includes("ADMIN") || task.createdBy.equals(user._id))
    ? task
    : null;
};
export const createTemporaryTeam = async (req, res) => {
  try {
    const { taskId, name, purpose = "", startDate, endDate } = req.body;
    if (!mongoose.isValidObjectId(taskId) || !name?.trim())
      return res
        .status(400)
        .json({
          success: false,
          message: "taskId and team name are required.",
        });
    const task = await canManage(taskId, req.employee);
    if (!task)
      return res
        .status(403)
        .json({
          success: false,
          message: "Only the task manager or admin can create this team.",
        });
    if (!["OPEN", "IN_PROGRESS"].includes(task.status))
      return res
        .status(409)
        .json({
          success: false,
          message: "Cannot create a team for a closed task.",
        });
    const s = startDate ? new Date(startDate) : undefined,
      e = endDate ? new Date(endDate) : undefined;
    if ((s && isNaN(s)) || (e && isNaN(e)) || (s && e && e < s))
      return res
        .status(400)
        .json({ success: false, message: "Invalid team dates." });
    const team = await TemporaryTeam.create({
      task: task._id,
      name: name.trim(),
      purpose,
      startDate: s,
      endDate: e,
      createdBy: req.employee._id,
    });
    await AuditLog.create({
      actor: req.employee._id,
      action: "TEMPORARY_TEAM_CREATED",
      entityType: "TemporaryTeam",
      entityId: team._id,
    });
    res
      .status(201)
      .json({
        success: true,
        data: await fill(TemporaryTeam.findById(team._id)),
      });
  } catch (e) {
    res
      .status(e.code === 11000 ? 409 : 400)
      .json({ success: false, message: e.message });
  }
};
export const getTemporaryTeams = async (req, res) => {
  const tasks = await Task.find(
    req.employee.roles.includes("ADMIN") ? {} : { createdBy: req.employee._id },
  ).select("_id");
  const filter = { task: { $in: tasks.map((t) => t._id) } };
  if (req.query.taskId) filter.task = req.query.taskId;
  const data = await fill(TemporaryTeam.find(filter).sort({ createdAt: -1 }));
  res.json({ success: true, count: data.length, data });
};
export const addTeamMember = async (req, res) => {
  try {
    const team = await TemporaryTeam.findById(req.params.id);
    if (!team)
      return res
        .status(404)
        .json({ success: false, message: "Team not found." });
    const task = await canManage(team.task, req.employee);
    if (!task)
      return res
        .status(403)
        .json({
          success: false,
          message: "Only task manager or admin can manage membership.",
        });
    if (
      team.status !== "ACTIVE" ||
      !["OPEN", "IN_PROGRESS"].includes(task.status)
    )
      return res
        .status(409)
        .json({ success: false, message: "Team or task is closed." });
    const { employeeId } = req.body;
    if (!mongoose.isValidObjectId(employeeId))
      return res
        .status(400)
        .json({ success: false, message: "Valid employeeId is required." });
    const interest = await Interest.findOne({
      task: team.task,
      employee: employeeId,
      status: "SELECTED",
    });
    if (!interest)
      return res
        .status(409)
        .json({
          success: false,
          message: "Only task-manager-accepted candidates can be added.",
        });
    const taskTeams = await TemporaryTeam.find({ task: task._id });
    const activeMembers = taskTeams.flatMap((t) => t.members.filter((m) => m.status === "ACTIVE"));
    if (activeMembers.some((m) => m.employee.equals(employeeId)))
      return res.status(409).json({ success: false, message: "Employee is already assigned to this task." });
    if (activeMembers.length >= task.teamSize)
      return res.status(409).json({ success: false, message: "Task team capacity has been reached." });
    team.members.push({ employee: employeeId, addedBy: req.employee._id });
    await team.save();
    await AuditLog.create({
      actor: req.employee._id,
      action: "TEAM_MEMBER_ADDED",
      entityType: "TemporaryTeam",
      entityId: team._id,
      details: { employeeId },
    });
    res.json({
      success: true,
      data: await fill(TemporaryTeam.findById(team._id)),
    });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};
export const removeTeamMember = async (req, res) => {
  const team = await TemporaryTeam.findById(req.params.id);
  if (!team)
    return res.status(404).json({ success: false, message: "Team not found." });
  const task = await canManage(team.task, req.employee);
  if (!task)
    return res.status(403).json({ success: false, message: "Not permitted." });
  const member = team.members.id(req.params.memberId);
  if (!member || member.status !== "ACTIVE")
    return res
      .status(404)
      .json({ success: false, message: "Active membership not found." });
  member.status = "REMOVED";
  member.removedAt = new Date();
  await team.save();
  const assignment = await Interest.findOne({ task: team.task, employee: member.employee, status: "SELECTED" });
  if (assignment) {
    assignment.status = "REMOVED_FROM_TEAM";
    assignment.taskManagerStatus = "REMOVED";
    assignment.decisionHistory.push({ stage: "TASK_MANAGER", decision: "REMOVED_FROM_TEAM", actor: req.employee._id });
    await assignment.save();
    await notify({ recipient: member.employee, actor: req.employee._id, type: "REMOVED_FROM_TEAM", title: "Task assignment ended", message: `You were removed from the temporary team for ${task.title}. Your allocation for this task has been released.`, entityType: "Interest", entityId: assignment._id });
  }
  await AuditLog.create({
    actor: req.employee._id,
    action: "TEAM_MEMBER_REMOVED",
    entityType: "TemporaryTeam",
    entityId: team._id,
    details: { employeeId: member.employee },
  });
  res.json({
    success: true,
    data: await fill(TemporaryTeam.findById(team._id)),
  });
};
export const updateTemporaryTeam = async (req, res) => {
  const team = await TemporaryTeam.findById(req.params.id);
  if (!team)
    return res.status(404).json({ success: false, message: "Team not found." });
  const task = await canManage(team.task, req.employee);
  if (!task) return res.status(403).json({ success: false, message: "Not permitted." });
  if (req.body.status === "ACTIVE" && !["OPEN", "IN_PROGRESS"].includes(task.status)) return res.status(409).json({ success: false, message: "A team cannot be reopened for a closed task." });
  for (const k of ["name", "purpose", "startDate", "endDate"])
    if (req.body[k] !== undefined) team[k] = req.body[k];
  if (req.body.status !== undefined) {
    if (!["ACTIVE", "CLOSED"].includes(req.body.status))
      return res
        .status(400)
        .json({ success: false, message: "Invalid status." });
    team.status = req.body.status;
  }
  if (team.startDate && team.endDate && team.endDate < team.startDate)
    return res
      .status(400)
      .json({ success: false, message: "End date cannot precede start date." });
  await team.save();
  await AuditLog.create({
    actor: req.employee._id,
    action: "TEMPORARY_TEAM_UPDATED",
    entityType: "TemporaryTeam",
    entityId: team._id,
    details: { fields: Object.keys(req.body) },
  });
  res.json({
    success: true,
    data: await fill(TemporaryTeam.findById(team._id)),
  });
};
