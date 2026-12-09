export const proficiencyRank = {
    Beginner: 1,
    Intermediate: 2,
    Advanced: 3,
    Expert: 4,
};
export function getEmployeeSkill(employee, skillName) {
    return employee.skills.find((s) => s.name.toLowerCase() === skillName.toLowerCase());
}
export function matchEmployeeToRequirements(employee, requirements) {
    const skillMatches = requirements.map((req) => {
        const empSkill = getEmployeeSkill(employee, req.skillName);
        const empProf = empSkill?.proficiency ?? null;
        const met = empProf !== null && proficiencyRank[empProf] >= proficiencyRank[req.minProficiency];
        return {
            skillName: req.skillName,
            required: req.minProficiency,
            employeeProficiency: empProf,
            met,
            hasSkill: empProf !== null,
        };
    });
    const matchedCount = skillMatches.filter((s) => s.met).length;
    const totalRequired = requirements.length;
    const fullMatch = matchedCount === totalRequired;
    const missing = skillMatches
        .filter((s) => !s.met)
        .map((s) => s.hasSkill
        ? `${s.skillName} (has ${s.employeeProficiency}, needs ${s.required})`
        : `${s.skillName} (not listed)`);
    let reason;
    if (fullMatch) {
        reason = `Meets all ${totalRequired} required skill${totalRequired > 1 ? 's' : ''}.`;
    }
    else if (matchedCount > 0) {
        reason = `Meets ${matchedCount} of ${totalRequired} required skills. Missing: ${missing.join(', ')}.`;
    }
    else {
        reason = `Does not meet any required skills. Missing: ${missing.join(', ')}.`;
    }
    return {
        employee,
        fullMatch,
        matchedCount,
        totalRequired,
        skillMatches,
        reason,
    };
}
export function rankEmployees(employees, requirements) {
    return employees
        .map((emp) => matchEmployeeToRequirements(emp, requirements))
        .sort((a, b) => {
        if (a.fullMatch !== b.fullMatch)
            return a.fullMatch ? -1 : 1;
        if (a.matchedCount !== b.matchedCount)
            return b.matchedCount - a.matchedCount;
        return a.employee.name.localeCompare(b.employee.name);
    });
}
export function getRecommendedTasks(employee, tasks) {
    return tasks
        .filter((t) => t.status === 'Open')
        .map((t) => {
        const match = matchEmployeeToRequirements(employee, t.requiredSkills);
        return { taskId: t.id, score: match.matchedCount / match.totalRequired, matched: match.matchedCount, total: match.totalRequired };
    })
        .filter((r) => r.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 4);
}
