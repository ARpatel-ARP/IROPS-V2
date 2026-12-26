export const normalizeSkillName = (value = "") => String(value).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
export const levenshteinDistance = (a = "", b = "") => {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = prev[0]; prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return prev[b.length];
};
export const compareSkillName = (input, catalogue) => {
  const normalized = normalizeSkillName(input);
  return catalogue.map((skill) => {
    const candidate = normalizeSkillName(skill.name);
    const distance = levenshteinDistance(normalized, candidate);
    const score = Math.max(0, Math.round((1 - distance / Math.max(normalized.length, candidate.length, 1)) * 100));
    return { skill, distance, score, matchType: distance === 0 ? "EXACT" : "SIMILAR" };
  }).filter((x) => x.distance === 0 || (Math.min(normalized.length, normalizeSkillName(x.skill.name).length) >= 4 && x.score >= 65)).sort((a, b) => b.score - a.score).slice(0, 8);
};
