import mongoose from "mongoose";
import Task from "../models/Task.js";
import Employee from "../models/Employee.js";
import { getEmployeeAvailability } from "../utils/availability.js";
export const matchEmployeesToTask = async (req, res) => {
  try {
    const { taskId } = req.params;
    if (!mongoose.isValidObjectId(taskId))
      return res
        .status(400)
        .json({ success: false, message: "Invalid task ID." });
    const task = await Task.findById(taskId).populate(
      "requiredSkills.skill",
      "name category",
    );
    if (!task)
      return res
        .status(404)
        .json({ success: false, message: "Task not found." });
    if (
      !req.employee.roles.includes("ADMIN") &&
      !task.createdBy.equals(req.employee._id)
    )
      return res.status(403).json({
        success: false,
        message: "Only the task manager or admin can view matching results.",
      });
    if (!["OPEN", "IN_PROGRESS"].includes(task.status))
      return res.status(409).json({
        success: false,
        message: "Only open or in-progress tasks can be matched.",
      });
    const employees = await Employee.find({
      isActive: true,
      department: task.department,
      _id: { $ne: task.createdBy },
    }).populate("skills.skill", "name category");
    const results = (await Promise.all(employees.map(async (employee) => {
        const map = new Map(
          employee.skills
            .filter((s) => s.skill)
            .map((s) => [String(s.skill._id), s]),
        );
        const breakdown = task.requiredSkills.map((r) => {
          const got = map.get(String(r.skill._id));
          const matched = !!got && got.proficiency >= r.minimumProficiency;
          return {
            skillId: r.skill._id,
            skillName: r.skill.name,
            requiredProficiency: r.minimumProficiency,
            employeeProficiency: got?.proficiency ?? null,
            mandatory: r.isMandatory,
            matched,
            reason: matched
              ? "MATCHED"
              : got
                ? "PROFICIENCY_TOO_LOW"
                : "SKILL_NOT_FOUND",
          };
        });
        const mandatory = breakdown.filter((x) => x.mandatory);
        const hit = mandatory.filter((x) => x.matched).length;
        return {
          employee: {
            _id: employee._id,
            employeeId: employee.employeeId,
            name: employee.name,
            department: employee.department,
            team: employee.team,
            jobTitle: employee.jobTitle,
          },
          matchedMandatoryCount: hit,
          mandatoryCount: mandatory.length,
          matchPercentage: mandatory.length
            ? Math.round((hit / mandatory.length) * 100)
            : 100,
          fullyQualified: mandatory.every((x) => x.matched),
          availability: await getEmployeeAvailability(employee._id, task),
          breakdown,
        };
      })))
      .filter((x) => x.breakdown.some((b) => b.matched))
      .sort(
        (a, b) =>
          Number(b.fullyQualified) - Number(a.fullyQualified) ||
          b.matchPercentage - a.matchPercentage ||
          a.employee.name.localeCompare(b.employee.name),
      );
    res.json({
      success: true,
      task: { _id: task._id, title: task.title, status: task.status },
      matchingRule:
        "Each mandatory skill must meet or exceed the task minimum proficiency. Optional skills are displayed but do not affect qualification. Matching never approves or selects a candidate.",
      count: results.length,
      qualifiedCount: results.filter((x) => x.fullyQualified).length,
      partialCount: results.filter((x) => !x.fullyQualified).length,
      data: results,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: "Matching failed." });
  }
};
