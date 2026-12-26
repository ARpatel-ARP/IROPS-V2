import test from "node:test";
import assert from "node:assert/strict";
import { normalizeSkillName, levenshteinDistance, compareSkillName } from "../utils/skillMatcher.js";

test("normalizes punctuation and spacing", () => {
  assert.equal(normalizeSkillName("Node JS"), "nodejs");
  assert.equal(normalizeSkillName("C++"), "c");
});

test("calculates Levenshtein distance", () => {
  assert.equal(levenshteinDistance("kitten", "sitting"), 3);
});

test("flags exact and likely naming variants", () => {
  const catalogue = [{ _id: "1", name: "Node.js" }, { _id: "2", name: "React.js" }, { _id: "3", name: "JavaScript" }];
  assert.equal(compareSkillName("Node JS", catalogue)[0].matchType, "EXACT");
  assert.ok(compareSkillName("React", catalogue).some((match) => match.skill.name === "React.js"));
});
