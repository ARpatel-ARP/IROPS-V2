import SkillRequest from "../models/SkillRequest.js";
import { findPotentialSkillMatches } from "../utils/skillDuplicateChecker.js";
import { normalizeSkillName } from "../utils/skillMatcher.js";
import Skill from "../models/Skill.js";
import mongoose from "mongoose";

export const createSkillRequest = async (req, res) => {
  try {
    const { name, category, description, justification } = req.body;

    if (
      !name ||
      typeof name !== "string" ||
      name.trim().length < 2 ||
      !category ||
      typeof category !== "string" ||
      !category.trim() ||
      !description ||
      typeof description !== "string" ||
      !description.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Skill name, category and description are required.",
      });
    }

    const cleanName = name.trim();

    // Check existing catalogue skills.
    const matches = await findPotentialSkillMatches(cleanName);

    // Reject if the skill already exists under the same normalized name.
    const exactMatch = matches.find(
      (match) =>
        normalizeSkillName(match.name) === normalizeSkillName(cleanName)
    );

    if (exactMatch) {
      return res.status(409).json({
        success: false,
        message: `This skill already exists as "${exactMatch.name}".`,
        potentialMatches: matches,
      });
    }

    // Prevent duplicate pending requests from the same employee.
    const existingRequest = await SkillRequest.findOne({
      requestedBy: req.employee._id,
      status: "PENDING",
    });

    if (
      existingRequest &&
      normalizeSkillName(existingRequest.name) ===
        normalizeSkillName(cleanName)
    ) {
      return res.status(409).json({
        success: false,
        message: "You have already submitted this skill request.",
      });
    }

    const request = await SkillRequest.create({
      name: cleanName,
      category: category.trim(),
      description: description.trim(),
      justification: justification?.trim() || "",
      requestedBy: req.employee._id,
      potentialMatches: matches.map((match) => ({
        skill: match.skill,
        matchType: match.matchType,
        score: match.score,
      })),
    });

    return res.status(201).json({
      success: true,
      message: "Skill request submitted for Admin verification.",
      data: request,
      potentialMatches: matches,
    });
  } catch (error) {
    console.error("Create skill request error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to submit skill request.",
    });
  }
};

// Get all skill requests (Admin)
export const getSkillRequests = async (req, res) => {
  try {
    const filter = {};

    if (req.query.status) {
      filter.status = req.query.status.toUpperCase();
    }

    const requests = await SkillRequest.find(filter)
      .populate("requestedBy", "name employeeId email department jobTitle")
      .populate("potentialMatches.skill", "name category")
      .populate("reviewedBy", "name employeeId")
      .populate("approvedSkill", "name category")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: requests.length,
      data: requests,
    });
  } catch (error) {
    console.error("Get skill requests error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch skill requests.",
    });
  }
};


// Approve a skill request (Admin)
export const approveSkillRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { existingSkillId, reason } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid skill request ID.",
      });
    }

    const request = await SkillRequest.findById(id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Skill request not found.",
      });
    }

    if (request.status !== "PENDING") {
      return res.status(400).json({
        success: false,
        message: "This request has already been reviewed.",
      });
    }

    let skill;

    // Admin can link the request to an existing catalogue skill.
    if (existingSkillId) {
      if (!mongoose.isValidObjectId(existingSkillId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid existing skill ID.",
        });
      }

      skill = await Skill.findById(existingSkillId);

      if (!skill) {
        return res.status(404).json({
          success: false,
          message: "Selected catalogue skill not found.",
        });
      }
    } else {
      // Check for an existing normalized match before creating.
      const allSkills = await Skill.find();

      skill = allSkills.find(
        (item) =>
          normalizeSkillName(item.name) ===
          normalizeSkillName(request.name)
      );

      // Create a new catalogue skill if no match exists.
      if (!skill) {
        skill = await Skill.create({
          name: request.name,
          category: request.category,
        });
      }
    }

    request.status = "APPROVED";
    request.reviewedBy = req.employee._id;
    request.approvedSkill = skill._id;
    request.reviewReason = reason?.trim() || "Approved by Admin";

    await request.save();

    return res.status(200).json({
      success: true,
      message: "Skill request approved successfully.",
      data: request,
    });
  } catch (error) {
    console.error("Approve skill request error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to approve skill request.",
    });
  }
};


// Reject a skill request (Admin)
export const rejectSkillRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid skill request ID.",
      });
    }

    const request = await SkillRequest.findById(id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Skill request not found.",
      });
    }

    if (request.status !== "PENDING") {
      return res.status(400).json({
        success: false,
        message: "This request has already been reviewed.",
      });
    }

    request.status = "REJECTED";
    request.reviewedBy = req.employee._id;
    request.reviewReason = reason?.trim() || "Rejected by Admin";

    await request.save();

    return res.status(200).json({
      success: true,
      message: "Skill request rejected.",
      data: request,
    });
  } catch (error) {
    console.error("Reject skill request error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to reject skill request.",
    });
  }
};