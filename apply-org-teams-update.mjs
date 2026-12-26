import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const write = (p, s) => fs.writeFileSync(path.join(root, p), s, "utf8");
const replaceOnce = (source, before, after, label) => {
  if (!source.includes(before)) throw new Error(`Could not locate ${label}; no files changed after this point.`);
  return source.replace(before, after);
};

// 1) Add organisational team API loading and state to the existing frontend.
let app = read("client/src/App.jsx");
app = replaceOnce(app,
  "availability: null });",
  "availability: null, organizationalTeams: [] });",
  "initial app state");
app = replaceOnce(app,
  "availability: null };",
  "availability: null, organizationalTeams: [] };",
  "logout app state");
app = replaceOnce(app,
  "if (u.roles.includes('ADMIN')) jobs.push(get('/auth/role-requests')",
  "if (u.roles.includes('ADMIN')) jobs.push(get('/organizational-teams').then((r) => { next.organizationalTeams = r.data || []; }).catch(() => {}), get('/auth/role-requests')",
  "admin data loading");
app = replaceOnce(app,
  "onSkillDelete={(id)=>act(()=>del(`/skills/${id}`),'Skill deleted.')}/>",
  "onSkillDelete={(id)=>act(()=>del(`/skills/${id}`),'Skill deleted.')} organizationalTeams={data.organizationalTeams||[]} onOrgTeamCreate={(body)=>act(()=>post('/organizational-teams',body),'Organisational team created.')}/>",
  "AdminPanel props");

const adminStart = app.indexOf("function AdminPanel(");
const adminEnd = app.indexOf("\nfunction SkillRequestReview", adminStart);
if (adminStart < 0 || adminEnd < 0) throw new Error("Could not locate AdminPanel component.");
const newAdmin = `function AdminPanel({employees,skills,roleRequests,skillRequests=[],organizationalTeams=[],onOrgTeamCreate,onSkillRequestApprove,onSkillRequestReject,onCreate,onRole,onEmployeeUpdate,onSkillCreate,onSkillDelete}) {
  const [form,setForm]=useState({employeeId:'',name:'',email:'',password:'',department:'',team:'',jobTitle:'',roles:['EMPLOYEE'],teamManager:''});
  const [teamName,setTeamName]=useState('');
  const [error,setError]=useState('');
  const [teamError,setTeamError]=useState('');
  const activeTeams=organizationalTeams.filter(t=>t.isActive!==false);
  const assignedManager=employees.find(e=>e.team===form.team&&e.roles?.includes('TEAM_MANAGER')&&e.isActive);
  const managers=employees.filter(e=>e.team===form.team&&e.roles?.includes('TEAM_MANAGER')&&e.isActive);
  const toggleRole=(role)=>setForm(p=>({...p,roles:p.roles.includes(role)?p.roles.filter(x=>x!==role):[...p.roles,role]}));
  const create=async(e)=>{
    e.preventDefault();setError('');
    if(!form.team){setError('Select an existing organisational team.');return;}
    if(form.roles.includes('TEAM_MANAGER')&&assignedManager){setError(\`A Home Manager is already assigned to \${form.team}: \${assignedManager.name} (\${assignedManager.employeeId}). Remove or reassign the existing manager first.\`);return;}
    if(form.teamManager&& !managers.some(m=>m._id===form.teamManager)){setError('The selected Home Manager must belong to the selected team.');return;}
    try{const ok=await onCreate({...form,teamManager:form.teamManager||undefined});if(!ok)return;setForm({employeeId:'',name:'',email:'',password:'',department:'',team:'',jobTitle:'',roles:['EMPLOYEE'],teamManager:''});}
    catch(err){setError(err.message);}
  };
  const addTeam=async(e)=>{e.preventDefault();setTeamError('');try{const ok=await onOrgTeamCreate({name:teamName.trim()});if(ok)setTeamName('');}catch(err){setTeamError(err.message);}};
  return <><SectionHead title="Administration" subtitle="Manage organisational teams, create employee accounts and review access requests."/>
    <div className="panel form-panel"><h3>Organisational teams</h3><p className="muted">These are permanent employee teams. They are separate from task-specific Temporary Teams.</p><form className="grid2" onSubmit={addTeam}><Field label="New team name" value={teamName} onChange={e=>setTeamName(e.target.value)} required/><div><button className="btn primary">Add team</button></div></form>{teamError&&<div className="alert error">{teamError}</div>}<div className="skill-select-grid">{activeTeams.map(t=><span className="skill-chip-admin" key={t._id}>{t.name}</span>)}{!activeTeams.length&&<Empty text="No organisational teams yet. Add your first team above."/></div></div>
    <form className="panel form-panel" onSubmit={create}><h3>Create employee account</h3>{error&&<div className="alert error">{error}</div>}<div className="grid3">{['employeeId','name','email','password','department','jobTitle'].map(k=><Field key={k} label={k.replace(/([A-Z])/g,' $1').replace(/^./,s=>s.toUpperCase())} type={k==='password'?'password':k==='email'?'email':'text'} minLength={k==='password'?8:undefined} value={form[k]} onChange={e=>setForm(p=>({...p,[k]:e.target.value}))} required/>)}</div>
    <div className="grid2"><SelectField label="Organisational team" value={form.team} onChange={v=>setForm(p=>({...p,team:v,teamManager:''}))} options={activeTeams.map(t=>({value:t.name,label:t.name}))} required/><SelectField label="Assigned Home Manager (optional)" value={form.teamManager} onChange={v=>setForm(p=>({...p,teamManager:v}))} options={managers.map(e=>({value:e._id,label:\`\${e.name} (\${e.employeeId})\`}))}/></div>
    {form.team&&assignedManager&&<div className="notice">Existing Home Manager for {form.team}: {assignedManager.name} ({assignedManager.employeeId}). A second Home Manager cannot be assigned to this team.</div>}
    <div className="required-skills-block"><label>Assign roles manually</label><div className="check-row">{['EMPLOYEE','TEAM_MANAGER','TASK_MANAGER','ADMIN'].map(role=><label key={role}><input type="checkbox" checked={form.roles.includes(role)} onChange={()=>toggleRole(role)}/>{ROLE_LABELS[role]}</label>)}</div></div>
    <button className="btn primary">Create account</button></form>
    <div className="panel"><SectionHead title="Pending role requests" subtitle="Approve or reject employee requests for elevated access."/>{roleRequests.map(e=><div className="role-request" key={e._id}><div><b>{e.name}</b><span>{e.employeeId} · {e.email}</span><small>Requested: {e.pendingRoleRequests?.join(', ')}</small></div><div><button className="btn success small" onClick={()=>onRole(e._id,{decision:'APPROVE'})}>Approve</button><button className="btn danger small" onClick={()=>onRole(e._id,{decision:'REJECT'})}>Reject</button></div></div>)}{!roleRequests.length&&<Empty text="No pending role requests."/>}</div>
    <div className="panel"><SectionHead title="New skill requests" subtitle="Review employee-submitted skills. Similar catalogue matches are shown so you can link duplicates instead of creating aliases manually."/>{skillRequests.filter(r=>r.status==='PENDING').map(r=><SkillRequestReview key={r._id} request={r} onApprove={onSkillRequestApprove} onReject={onSkillRequestReject}/>)}{!skillRequests.some(r=>r.status==='PENDING')&&<Empty text="No pending skill requests."/>}</div>
    <div className="panel table-wrap"><SectionHead title="Employee directory" subtitle={\`\${employees.length} registered employees\`}/><table><thead><tr><th>Employee</th><th>Department / Team</th><th>Job title</th><th>Roles</th><th>Status</th><th>Access</th></tr></thead><tbody>{employees.map(e=><tr key={e._id}><td><b>{e.name}</b><small>{e.employeeId} · {e.email}</small></td><td>{e.department} / {e.team}</td><td>{e.jobTitle}</td><td>{e.roles?.join(', ')}</td><td>{e.isActive?'Active':'Inactive'}</td><td><button className={\`btn small \${e.isActive?'danger':'success'}\`} onClick={()=>onEmployeeUpdate(e._id,{isActive:!e.isActive})}>{e.isActive?'Deactivate':'Activate'}</button></td></tr>)}</tbody></table></div>
    <div className="panel"><SectionHead title="Skill catalogue" subtitle="Maintain skills available for employee profiles and task requirements."/><SkillCatalog skills={skills} onCreate={onSkillCreate} onDelete={onSkillDelete}/></div></>;
}`;
app = app.slice(0,adminStart)+newAdmin+app.slice(adminEnd);
write("client/src/App.jsx",app);

// 2) Add organisational-team validation and one-home-manager-per-team enforcement.
let employee = read("server/controllers/employeeController.js");
employee = replaceOnce(employee,
  'import Skill from "../models/Skill.js";',
  'import Skill from "../models/Skill.js";\nimport OrganizationalTeam from "../models/OrganizationalTeam.js";',
  "employee controller imports");
employee = replaceOnce(employee,
  '    // Validate assigned manager\n    if (teamManager && !mongoose.isValidObjectId(teamManager)) {',
  `    const organizationalTeam = await OrganizationalTeam.findOne({ name: team.trim(), isActive: true });
    if (!organizationalTeam) return res.status(400).json({ success: false, message: "Select a valid active organisational team from the catalogue." });

    if (roles.includes("TEAM_MANAGER")) {
      const existingManager = await Employee.findOne({ team: team.trim(), roles: "TEAM_MANAGER", isActive: true });
      if (existingManager) return res.status(409).json({ success: false, message: \`A Home Manager is already assigned to \${team}: \${existingManager.name} (\${existingManager.employeeId}).\` });
    }

    // Validate assigned manager
    if (teamManager && !mongoose.isValidObjectId(teamManager)) {`,
  "create employee team and manager validation");
employee = replaceOnce(employee,
  '        roles: "TEAM_MANAGER",\n        isActive: true,',
  '        roles: "TEAM_MANAGER",\n        team: team.trim(),\n        isActive: true,',
  "assigned manager must belong to selected team");
employee = replaceOnce(employee,
  '    if (\n      update.roles &&\n      (!Array.isArray(update.roles) ||',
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
      });
      if (existingManager) return res.status(409).json({ success: false, message: \`A Home Manager is already assigned to \${targetTeam}: \${existingManager.name} (\${existingManager.employeeId}).\` });
    }
    if (
      update.roles &&
      (!Array.isArray(update.roles) ||`,
  "employee update role validation");
write("server/controllers/employeeController.js",employee);

// 3) Register the new API route.
let serverApp=read("server/app.js");
serverApp=replaceOnce(serverApp,
  'import teamRoutes from "./routes/teamRoutes.js";',
  'import teamRoutes from "./routes/teamRoutes.js";\nimport organizationalTeamRoutes from "./routes/organizationalTeamRoutes.js";',
  "app route imports");
serverApp=replaceOnce(serverApp,
  'app.use("/api/teams", teamRoutes);',
  'app.use("/api/teams", teamRoutes);\napp.use("/api/organizational-teams", organizationalTeamRoutes);',
  "app route registration");
write("server/app.js",serverApp);

// 4) New model, controller and routes.
write("server/models/OrganizationalTeam.js", `import mongoose from "mongoose";

const organizationalTeamSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true, maxlength: 80 },
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", default: null },
}, { timestamps: true });

export default mongoose.model("OrganizationalTeam", organizationalTeamSchema);
`);
write("server/controllers/organizationalTeamController.js", `import OrganizationalTeam from "../models/OrganizationalTeam.js";
import Employee from "../models/Employee.js";

export const getOrganizationalTeams = async (req, res) => {
  try {
    const teams = await OrganizationalTeam.find().sort({ name: 1 });
    res.json({ success: true, count: teams.length, data: teams });
  } catch (error) {
    res.status(500).json({ success: false, message: "Could not retrieve organisational teams." });
  }
};

export const createOrganizationalTeam = async (req, res) => {
  try {
    const name = String(req.body.name || "").trim().replace(/\\s+/g, " ");
    if (!name) return res.status(400).json({ success: false, message: "Team name is required." });
    const existing = await OrganizationalTeam.findOne({ name: { $regex: \`^\${name.replace(/[.*+?^\${}()|[\\]\\\\]/g, "\\\\$&")}$\`, $options: "i" } });
    if (existing) {
      if (!existing.isActive) {
        existing.isActive = true;
        await existing.save();
        return res.status(200).json({ success: true, message: "Organisational team reactivated.", data: existing });
      }
      return res.status(409).json({ success: false, message: "This organisational team already exists." });
    }
    const team = await OrganizationalTeam.create({ name, createdBy: req.employee._id });
    res.status(201).json({ success: true, message: "Organisational team created.", data: team });
  } catch (error) {
    res.status(error.code === 11000 ? 409 : 400).json({ success: false, message: error.message });
  }
};

export const deactivateOrganizationalTeam = async (req, res) => {
  try {
    const team = await OrganizationalTeam.findById(req.params.id);
    if (!team) return res.status(404).json({ success: false, message: "Organisational team not found." });
    const employeeCount = await Employee.countDocuments({ team: team.name, isActive: true });
    if (employeeCount) return res.status(409).json({ success: false, message: \`Cannot deactivate: \${employeeCount} active employee(s) still belong to this team.\` });
    team.isActive = false;
    await team.save();
    res.json({ success: true, data: team });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
`);
write("server/routes/organizationalTeamRoutes.js", `import express from "express";
import { protect, authorizeRoles } from "../middleware/authmiddleware.js";
import { getOrganizationalTeams, createOrganizationalTeam, deactivateOrganizationalTeam } from "../controllers/organizationalTeamController.js";

const router = express.Router();
router.use(protect);
router.get("/", authorizeRoles("ADMIN"), getOrganizationalTeams);
router.post("/", authorizeRoles("ADMIN"), createOrganizationalTeam);
router.patch("/:id/deactivate", authorizeRoles("ADMIN"), deactivateOrganizationalTeam);
export default router;
`);

console.log("IROPS organisational teams update applied.");
