import SkillRequest from "../models/SkillRequest.js";
import { findPotentialSkillMatches } from "../utils/skillDuplicateChecker.js";
import { normalizeSkillName } from "../utils/skillMatcher.js";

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
      requestedBy: req.user._id,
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
      requestedBy: req.user._id,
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