import Skill from "../models/Skill.js";
import {
  normalizeSkillName,
  levenshteinDistance,
} from "./skillMatcher.js";

export const findPotentialSkillMatches = async (input) => {
  const normalizedInput = normalizeSkillName(input);

  if (!normalizedInput) return [];

  const skills = await Skill.find().select("name category");

  const matches = [];

  for (const skill of skills) {
    const normalizedName = normalizeSkillName(skill.name);

    if (!normalizedName) continue;

    const distance = levenshteinDistance(
      normalizedInput,
      normalizedName
    );

    const maxLength = Math.max(
      normalizedInput.length,
      normalizedName.length
    );

    const similarity =
      1 - distance / maxLength;

    let matchType = null;
    let score = 0;

    if (normalizedInput === normalizedName) {
      matchType = "EXACT";
      score = 100;
    } else if (
      distance <= (normalizedInput.length <= 8 ? 2 : 3)
    ) {
      matchType = "SIMILAR";
      score = Math.round(similarity * 100);
    }

    if (matchType) {
      matches.push({
        skill: skill._id,
        name: skill.name,
        category: skill.category,
        matchType,
        score,
      });
    }
  }

  return matches
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
};