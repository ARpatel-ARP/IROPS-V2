import mongoose from "mongoose";
import Skill from "../models/Skill.js";
import SkillRequest from "../models/SkillRequest.js";
import AuditLog from "../models/AuditLog.js";
import { compareSkillName, normalizeSkillName } from "../utils/skillMatcher.js";
import { notify } from "../utils/notify.js";
const populate = (q) => q.populate("requestedBy", "name employeeId department jobTitle").populate("potentialMatches.skill", "name category").populate("reviewedBy", "name employeeId").populate("approvedSkill", "name category");
export const createSkillRequest = async (req, res) => {
  try {
    const { name, category, description = "", justification = "" } = req.body;
    if (typeof name !== "string" || name.trim().length < 2 || typeof category !== "string" || !category.trim()) return res.status(400).json({ success: false, message: "A skill name and category are required." });
    const normalizedName = normalizeSkillName(name);
    if (!normalizedName) return res.status(400).json({ success: false, message: "Enter a valid skill name." });
    const catalogue = await Skill.find().select("name category");
    const matches = compareSkillName(name, catalogue);
    if (matches.some((m) => m.matchType === "EXACT")) return res.status(409).json({ success: false, message: `This skill already exists as “${matches[0].skill.name}”. Add it from the skill catalogue instead.`, matches });
    const pending = await SkillRequest.findOne({ requestedBy: req.employee._id, normalizedName, status: "PENDING" });
    if (pending) return res.status(409).json({ success: false, message: "You already have a pending request for this skill." });
    const doc = await SkillRequest.create({ name: name.trim(), normalizedName, category: category.trim(), description, justification, requestedBy: req.employee._id, potentialMatches: matches.map((m) => ({ skill: m.skill._id, matchType: m.matchType, score: m.score })) });
    await AuditLog.create({ actor: req.employee._id, action: "SKILL_REQUEST_SUBMITTED", entityType: "SkillRequest", entityId: doc._id, details: { name: doc.name, potentialMatches: matches.length } });
    res.status(201).json({ success: true, message: matches.length ? "Request submitted. Similar catalogue skills were flagged for admin review." : "Skill request submitted for admin review.", data: await populate(SkillRequest.findById(doc._id)) });
  } catch (e) { res.status(400).json({ success: false, message: e.message }); }
};
export const getSkillRequests = async (_req, res) => {
  const data = await populate(SkillRequest.find().sort({ status: 1, createdAt: -1 }));
  res.json({ success: true, count: data.length, data });
};
export const getMySkillRequests = async (req, res) => {
  const data = await populate(SkillRequest.find({ requestedBy: req.employee._id }).sort({ createdAt: -1 }));
  res.json({ success: true, count: data.length, data });
};
export const approveSkillRequest = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid request ID." });
    const doc = await SkillRequest.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: "Skill request not found." });
    if (doc.status !== "PENDING") return res.status(409).json({ success: false, message: "This request has already been reviewed." });
    const { existingSkillId, category, reviewReason = "" } = req.body;
    let skill;
    if (existingSkillId) {
      if (!mongoose.isValidObjectId(existingSkillId)) return res.status(400).json({ success: false, message: "Invalid catalogue skill ID." });
      skill = await Skill.findById(existingSkillId);
      if (!skill) return res.status(404).json({ success: false, message: "Catalogue skill not found." });
    } else {
      const escaped = doc.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const exact = await Skill.findOne({ name: new RegExp(`^${escaped}$`, "i") });
      if (exact) return res.status(409).json({ success: false, message: `A similar skill already exists: ${exact.name}. Link the request to it instead.` });
      skill = await Skill.create({ name: doc.name, category: category?.trim() || doc.category });
    }
    doc.status = "APPROVED"; doc.reviewedBy = req.employee._id; doc.reviewReason = reviewReason.trim(); doc.approvedSkill = skill._id;
    await doc.save();
    await AuditLog.create({ actor: req.employee._id, action: "SKILL_REQUEST_APPROVED", entityType: "SkillRequest", entityId: doc._id, details: { skillId: skill._id, createdNew: !existingSkillId }, reason: reviewReason });
    await notify({ recipient: doc.requestedBy, actor: req.employee._id, type: "SKILL_REQUEST_APPROVED", title: "Skill request approved", message: `Your requested skill “${doc.name}” was approved and linked to ${skill.name}.`, entityType: "SkillRequest", entityId: doc._id });
    res.json({ success: true, message: `Request approved and linked to ${skill.name}.`, data: await populate(SkillRequest.findById(doc._id)) });
  } catch (e) { res.status(e.code === 11000 ? 409 : 400).json({ success: false, message: e.message }); }
};
export const rejectSkillRequest = async (req, res) => {
  const doc = await SkillRequest.findById(req.params.id);
  if (!doc) return res.status(404).json({ success: false, message: "Skill request not found." });
  if (doc.status !== "PENDING") return res.status(409).json({ success: false, message: "This request has already been reviewed." });
  const reason = String(req.body.reason || "").trim();
  if (!reason) return res.status(400).json({ success: false, message: "A reason is required when rejecting a request." });
  doc.status = "REJECTED"; doc.reviewedBy = req.employee._id; doc.reviewReason = reason; await doc.save();
  await AuditLog.create({ actor: req.employee._id, action: "SKILL_REQUEST_REJECTED", entityType: "SkillRequest", entityId: doc._id, reason });
  await notify({ recipient: doc.requestedBy, actor: req.employee._id, type: "SKILL_REQUEST_REJECTED", title: "Skill request update", message: `Your requested skill “${doc.name}” was not approved. ${reason}`, entityType: "SkillRequest", entityId: doc._id });
  res.json({ success: true, message: "Skill request rejected.", data: await populate(SkillRequest.findById(doc._id)) });
};
