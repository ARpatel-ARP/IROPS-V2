import Skill from "../models/Skill.js";
import {
  normalizeSkillName,
  levenshteinDistance,
} from "../utils/skillMatcher.js";

export const getSkillSuggestions = async (req, res) => {
  try {
    const query = req.query.q?.trim();

    if (!query || query.length < 2 || query.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Enter a skill name containing 2-100 characters.",
      });
    }

    const normalizedQuery = normalizeSkillName(query);

    const skills = await Skill.find().select("name category");

    const matches = skills
      .map((skill) => {
        const normalizedName = normalizeSkillName(skill.name);

        const distance = levenshteinDistance(
          normalizedQuery,
          normalizedName
        );

        return {
          skill,
          distance,
          exact: normalizedQuery === normalizedName,
        };
      })
      .filter(({ exact, distance, skill }) => {
        if (exact) return true;

        const normalizedName = normalizeSkillName(skill.name);
        const maxDistance = normalizedQuery.length <= 8 ? 2 : 3;

        return (
          distance <= maxDistance ||
          normalizedName.includes(normalizedQuery) ||
          normalizedQuery.includes(normalizedName)
        );
      })
      .sort((a, b) => {
        if (a.exact !== b.exact) return a.exact ? -1 : 1;
        return a.distance - b.distance;
      })
      .slice(0, 8)
      .map(({ skill, exact }) => ({
        _id: skill._id,
        name: skill.name,
        category: skill.category,
        matchType: exact ? "EXACT" : "SUGGESTION",
      }));

    res.json({
      success: true,
      query,
      count: matches.length,
      data: matches,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve skill suggestions.",
    });
  }
};

export const createSkill = async (req, res) => {
  try {
    const { name, category } = req.body;
    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof category !== "string" ||
      !category.trim()
    )
      return res
        .status(400)
        .json({ success: false, message: "Name and category are required." });
    const data = await Skill.create({
      name: name.trim(),
      category: category.trim(),
    });
    res.status(201).json({ success: true, data });
  } catch (e) {
    res
      .status(e.code === 11000 ? 409 : 400)
      .json({ success: false, message: e.message });
  }
};
export const getSkills = async (req, res) => {
  const data = await Skill.find().sort({ name: 1 });
  res.json({ success: true, count: data.length, data });
};
export const updateSkill = async (req, res) => {
  try {
    const data = await Skill.findByIdAndUpdate(
      req.params.id,
      { $set: { name: req.body.name, category: req.body.category } },
      { new: true, runValidators: true },
    );
    if (!data)
      return res
        .status(404)
        .json({ success: false, message: "Skill not found." });
    res.json({ success: true, data });
  } catch (e) {
    res
      .status(e.code === 11000 ? 409 : 400)
      .json({ success: false, message: e.message });
  }
};
export const deleteSkill = async (req, res) => {
  const Employee = (await import("../models/Employee.js")).default;
  const Task = (await import("../models/Task.js")).default;
  const used = await Promise.all([
    Employee.exists({ "skills.skill": req.params.id }),
    Task.exists({ "requiredSkills.skill": req.params.id }),
  ]);
  if (used.some(Boolean))
    return res.status(409).json({
      success: false,
      message: "Skill is in use; deactivate or retain it instead.",
    });
  const data = await Skill.findByIdAndDelete(req.params.id);
  if (!data)
    return res
      .status(404)
      .json({ success: false, message: "Skill not found." });
  res.json({ success: true, message: "Skill deleted." });
};
