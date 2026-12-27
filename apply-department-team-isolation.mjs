import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const backedUp = new Set();
const write = (p, s) => {
  const fullPath = path.join(root, p);
  if (!backedUp.has(p)) {
    fs.copyFileSync(fullPath, `${fullPath}.before-department-update.bak`);
    backedUp.add(p);
  }
  fs.writeFileSync(fullPath, s, "utf8");
};
function replaceOnce(source, before, after, label) {
  const count = source.split(before).length - 1;
  if (count !== 1) throw new Error(`${label}: expected one matching block, found ${count}. No files after this point were changed.`);
  return source.replace(before, after);
}
function replaceLine(p, startsWith, replacement, label) {
  const source = read(p);
  const lines = source.split(/\r?\n/);
  const matches = lines.map((line, index) => ({ line, index })).filter((x) => x.line.trimStart().startsWith(startsWith));
  if (matches.length !== 1) throw new Error(`${p} — ${label}: expected one matching line, found ${matches.length}.`);
  lines[matches[0].index] = replacement;
  write(p, lines.join("\n"));
  console.log(`Updated ${p} — ${label}`);
}
function patch(p, changes) {
  let source = read(p);
  for (const [before, after, label] of changes) source = replaceOnce(source, before, after, `${p} — ${label}`);
  write(p, source);
  console.log(`Updated ${p}`);
}

// Organizational teams are department-scoped. Existing legacy team records can be
// assigned a department by submitting the same team name with its department.
patch("server/models/OrganizationalTeam.js", [[
`  name: { type: String, required: true, trim: true, unique: true, maxlength: 80 },`,
`  name: { type: String, required: true, trim: true, unique: true, maxlength: 80 },
  department: { type: String, required: true, trim: true, maxlength: 80 },`,
"add department to organisational team model"
]]);

patch("server/controllers/organizationalTeamController.js", [[
`    const name = String(req.body.name || "").trim().replace(/\\s+/g, " ");
    if (!name) return res.status(400).json({ success: false, message: "Team name is required." });`,
`    const name = String(req.body.name || "").trim().replace(/\\s+/g, " ");
    const department = String(req.body.department || "").trim().replace(/\\s+/g, " ");
    if (!name || !department) return res.status(400).json({ success: false, message: "Both department and team name are required." });`,
"require department on team creation"
], [
`    if (existing) {
      if (!existing.isActive) {
        existing.isActive = true;
        await existing.save();
        return res.status(200).json({ success: true, message: "Organisational team reactivated.", data: existing });
      }
      return res.status(409).json({ success: false, message: "This organisational team already exists." });
    }
    const team = await OrganizationalTeam.create({ name, createdBy: req.employee._id });`,
`    if (existing) {
      if (existing.department && existing.department.toLowerCase() !== department.toLowerCase()) {
        return res.status(409).json({ success: false, message: \`This team already belongs to \${existing.department}.\` });
      }
      existing.department = department;
      existing.isActive = true;
      await existing.save();
      return res.status(200).json({ success: true, message: "Organisational team updated/reactivated with its department.", data: existing });
    }
    const team = await OrganizationalTeam.create({ name, department, createdBy: req.employee._id });`,
"attach department to new and legacy teams"
]]);

patch("server/controllers/employeeController.js", [[
`    const organizationalTeam = await OrganizationalTeam.findOne({ name: team.trim(), isActive: true });
    if (!organizationalTeam) return res.status(400).json({ success: false, message: "Select a valid active organisational team from the catalogue." });`,
`    const organizationalTeam = await OrganizationalTeam.findOne({ name: team.trim(), department: department.trim(), isActive: true });
    if (!organizationalTeam) return res.status(400).json({ success: false, message: "Select an active organisational team that belongs to the selected department." });`,
"validate team within department"
], [
`      const existingManager = await Employee.findOne({ team: team.trim(), roles: "TEAM_MANAGER", isActive: true });`,
`      const existingManager = await Employee.findOne({ department: department.trim(), team: team.trim(), roles: "TEAM_MANAGER", isActive: true });`,
"make home manager unique within department and team"
], [
`        team: team.trim(),
        isActive: true,`,
`        team: team.trim(),
        department: department.trim(),
        isActive: true,`,
"validate home manager department"
], [
`    const filter = {};
    if (team) filter.team = team;
    if (department) filter.department = department;`,
`    const filter = {};
    if (req.employee.roles.includes("ADMIN")) {
      if (department) filter.department = department;
    } else {
      filter.department = req.employee.department;
    }
    if (team) filter.team = team;`,
"scope employee directory to own department"
], [
`  const data = await Employee.findById(req.params.id)
    .select("-passwordHash")`,
`  const data = await Employee.findOne(
    req.employee.roles.includes("ADMIN") || req.employee._id.toString() === req.params.id
      ? { _id: req.params.id }
      : { _id: req.params.id, department: req.employee.department },
  )
    .select("-passwordHash")`,
"prevent cross-department employee profile reads"
], [
`    if (update.team !== undefined) {
      if (typeof update.team !== "string" || !update.team.trim() ||
          !(await OrganizationalTeam.exists({ name: update.team.trim(), isActive: true }))) {
        return res.status(400).json({ success: false, message: "Select a valid active organisational team." });
      }
      update.team = update.team.trim();
    }
    if (update.roles && update.roles.includes("TEAM_MANAGER")) {
      const target = await Employee.findById(req.params.id).select("team");
      const targetTeam = update.team || target?.team;
      const existingManager = await Employee.findOne({
        _id: { $ne: req.params.id }, team: targetTeam, roles: "TEAM_MANAGER", isActive: true
      });`,
`    const targetEmployee = await Employee.findById(req.params.id).select("department team");
    if (!targetEmployee) return res.status(404).json({ success: false, message: "Employee not found." });
    const targetDepartment = String(update.department ?? targetEmployee.department).trim();
    const targetTeam = String(update.team ?? targetEmployee.team).trim();
    if (update.department !== undefined || update.team !== undefined) {
      if (!targetDepartment || !targetTeam || !(await OrganizationalTeam.exists({ name: targetTeam, department: targetDepartment, isActive: true }))) {
        return res.status(400).json({ success: false, message: "The selected team must belong to the selected department." });
      }
      update.department = targetDepartment;
      update.team = targetTeam;
    }
    if (update.roles && update.roles.includes("TEAM_MANAGER")) {
      const existingManager = await Employee.findOne({
        _id: { $ne: req.params.id }, department: targetDepartment, team: targetTeam, roles: "TEAM_MANAGER", isActive: true
      });`,
"validate employee department/team edits and manager uniqueness"
]]);

patch("server/controllers/taskController.js", [[
`    if (!["DRAFT", "OPEN"].includes(status))`,
`    if (!req.employee.roles.includes("ADMIN") && department.trim().toLowerCase() !== String(req.employee.department || "").trim().toLowerCase())
      return res.status(403).json({ success: false, message: "You can create tasks only for your own department." });
    if (!["DRAFT", "OPEN"].includes(status))`,
"restrict task creation to creator department"
], [
`  if (!data)
    return res.status(404).json({ success: false, message: "Task not found." });
  res.json({ success: true, data });
};
export const updateTask`,
`  if (!data || (!req.employee.roles.includes("ADMIN") && String(data.department).toLowerCase() !== String(req.employee.department || "").toLowerCase()))
    return res.status(404).json({ success: false, message: "Task not found." });
  res.json({ success: true, data });
};
export const updateTask`,
"block direct cross-department task lookup"
], [
`    if (
      !req.employee.roles.includes("ADMIN") &&
      !task.createdBy.equals(req.employee._id)
    )`,
`    if (!req.employee.roles.includes("ADMIN") && String(task.department).toLowerCase() !== String(req.employee.department || "").toLowerCase())
      return res.status(404).json({ success: false, message: "Task not found." });
    if (
      !req.employee.roles.includes("ADMIN") &&
      !task.createdBy.equals(req.employee._id)
    )`,
"restrict task updates to same department"
], [
`    for (const k of allowed)
      if (req.body[k] !== undefined) task[k] = req.body[k];`,
`    if (!req.employee.roles.includes("ADMIN") && req.body.department !== undefined && String(req.body.department).trim().toLowerCase() !== String(task.department).toLowerCase())
      return res.status(403).json({ success: false, message: "You cannot move a task into another department." });
    for (const k of allowed)
      if (req.body[k] !== undefined) task[k] = req.body[k];`,
"prevent moving tasks across departments"
]]);

replaceLine(
  "server/controllers/taskController.js",
  "if (req.query.department) filter.department = new RegExp(",
  '    if (req.employee.roles.includes("ADMIN")) { if (req.query.department) filter.department = new RegExp("^" + String(req.query.department).replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&") + "$", "i"); } else { filter.department = new RegExp("^" + String(req.employee.department || "").replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&") + "$", "i"); }',
  "scope task listing to employee department"
);

patch("server/controllers/matchController.js", [[
`    const employees = await Employee.find({
      isActive: true,
      _id: { $ne: task.createdBy },
    }).populate("skills.skill", "name category");`,
`    const employees = await Employee.find({
      isActive: true,
      department: task.department,
      _id: { $ne: task.createdBy },
    }).populate("skills.skill", "name category");`,
"only match employees from task department"
]]);

patch("server/controllers/interestController.js", [[
`    if (!["OPEN", "IN_PROGRESS"].includes(task.status))`,
`    if (String(task.department || "").trim().toLowerCase() !== String(req.employee.department || "").trim().toLowerCase())
      return res.status(403).json({ success: false, message: "You can express interest only in tasks from your own department." });
    if (!["OPEN", "IN_PROGRESS"].includes(task.status))`,
"enforce department boundary on task interest"
]]);
patch("server/controllers/interestController.js", [[
`    const manager = await Employee.findOne({
      _id: req.employee.teamManager,
      isActive: true,
      roles: "TEAM_MANAGER",
    });`,
`    const manager = await Employee.findOne({
      _id: req.employee.teamManager,
      isActive: true,
      roles: "TEAM_MANAGER",
      department: req.employee.department,
      team: req.employee.team,
    });`,
"require assigned home manager to match employee department and team"
], [
`    if (
      doc.status !== "PENDING_TASK_MANAGER_DECISION" ||
      doc.managerStatus !== "APPROVED"
    )`,
`    if (String(doc.employee.department || "").trim().toLowerCase() !== String(doc.task.department || "").trim().toLowerCase())
      return res.status(403).json({ success: false, message: "Employees can only be assigned to tasks within their own department." });
    if (
      doc.status !== "PENDING_TASK_MANAGER_DECISION" ||
      doc.managerStatus !== "APPROVED"
    )`,
"block legacy cross-department assignment during task-manager decision"
]]);

console.log("Department/team separation and department-level task isolation applied.");
