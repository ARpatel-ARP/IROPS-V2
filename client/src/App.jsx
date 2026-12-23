import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Briefcase,
  Building2,
  Check,
  ChevronRight,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  UserRound,
  X,
  Wrench,
} from "lucide-react";
import { get, post, patch, del } from "./services/api";

const ROLE_LABELS = {
  EMPLOYEE: "Employee",
  TEAM_MANAGER: "Home Manager",
  TASK_MANAGER: "Task Manager",
  ADMIN: "Administrator",
};
const PROF = ["Beginner", "Basic", "Intermediate", "Advanced", "Expert"];
const num = (v) => Number(v || 0);
const idOf = (v) => (typeof v === "object" && v ? v._id : v);
const fmtDate = (v) => (v ? new Date(v).toLocaleDateString() : "—");

function Auth({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    email: "",
    password: "",
    employeeId: "",
    name: "",
    department: "",
    team: "",
    jobTitle: "",
    requestedRoles: [],
  });
  const change = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "login") await onLogin(form.email, form.password);
      else {
        const r = await post("/auth/register", {
          ...form,
          requestedRoles: form.requestedRoles,
        });
        setMode("login");
        setError(r.message || "Account created. You can now sign in.");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const toggleRole = (role) =>
    setForm((p) => ({
      ...p,
      requestedRoles: p.requestedRoles.includes(role)
        ? p.requestedRoles.filter((x) => x !== role)
        : [...p.requestedRoles, role],
    }));
  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="brand-mark">I</div>
        <p className="eyebrow">INTELLIGENT RESOURCE & OPERATIONS PLANNING</p>
        <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="muted">Sign in to access your IROPS workspace.</p>
        {error && <div className="notice">{error}</div>}
        <form onSubmit={submit} className="form-stack">
          {mode === "register" && (
            <>
              <Field
                label="Employee ID"
                name="employeeId"
                value={form.employeeId}
                onChange={change}
                required
              />
              <Field
                label="Full name"
                name="name"
                value={form.name}
                onChange={change}
                required
              />
              <div className="grid2">
                <Field
                  label="Department"
                  name="department"
                  value={form.department}
                  onChange={change}
                  required
                />
                <Field
                  label="Team"
                  name="team"
                  value={form.team}
                  onChange={change}
                  required
                />
              </div>
              <Field
                label="Job title"
                name="jobTitle"
                value={form.jobTitle}
                onChange={change}
                required
              />
              <div>
                <label>Request elevated access (optional)</label>
                <div className="check-row">
                  <label>
                    <input
                      type="checkbox"
                      checked={form.requestedRoles.includes("TEAM_MANAGER")}
                      onChange={() => toggleRole("TEAM_MANAGER")}
                    />{" "}
                    Home Manager
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={form.requestedRoles.includes("TASK_MANAGER")}
                      onChange={() => toggleRole("TASK_MANAGER")}
                    />{" "}
                    Task Manager
                  </label>
                </div>
              </div>
            </>
          )}
          <Field
            label="Work email"
            name="email"
            type="email"
            value={form.email}
            onChange={change}
            required
          />
          <Field
            label="Password"
            name="password"
            type="password"
            value={form.password}
            onChange={change}
            required
            minLength={8}
          />
          <button className="btn primary full" disabled={busy}>
            {busy
              ? "Please wait…"
              : mode === "login"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>
        <button
          className="text-btn"
          onClick={() => {
            setMode(mode === "login" ? "register" : "login");
            setError("");
          }}
        >
          {mode === "login"
            ? "New to IROPS? Create an account"
            : "Already registered? Sign in"}
        </button>
        <p className="auth-foot">
          Access is controlled by your assigned system roles.
        </p>
      </div>
    </div>
  );
}
function Field({ label, ...props }) {
  return (
    <div className="field">
      <label>{label}</label>
      <input {...props} />
    </div>
  );
}
function SelectField({ label, value, onChange, options, required = false }) {
  return (
    <div className="field">
      <label>{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
      >
        <option value="">Select…</option>
        {options.map((o) => (
          <option key={o.value ?? o._id} value={o.value ?? o._id}>
            {o.label ?? o.name}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("irops-token"));
  const [user, setUser] = useState(null);
  const [view, setView] = useState("overview");
  const [data, setData] = useState({
    dashboard: {},
    employees: [],
    tasks: [],
    skills: [],
    interests: [],
    managerQueue: [],
    taskQueue: [],
    selectedCandidates: [],
    teams: [],
    roleRequests: [],
    skillRequests: [],
    audit: [],
  });
  const [loading, setLoading] = useState(false);
  const [booting, setBooting] = useState(!!localStorage.getItem("irops-token"));
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [search, setSearch] = useState("");
  const roles = user?.roles || [];
  const isAdmin = roles.includes("ADMIN");
  const isHome = roles.includes("TEAM_MANAGER") || isAdmin;
  const isTask = roles.includes("TASK_MANAGER") || isAdmin;
  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  };

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const [me, dash, employees, tasks, skills, interests] = await Promise.all(
        [
          get("/auth/me"),
          get("/dashboard"),
          get("/employees"),
          get("/tasks"),
          get("/skills"),
          get("/interests/mine"),
        ],
      );
      const employeeList = employees.data || [];
      // GET /employees returns populated skill references; use that record for the signed-in profile.
      const u =
        employeeList.find((employee) => employee._id === me.employee?._id) ||
        me.employee;
      setUser(u);
      const next = {
        dashboard: dash.data || {},
        employees: employeeList,
        tasks: tasks.data || [],
        skills: skills.data || [],
        interests: interests.data || [],
        managerQueue: [],
        taskQueue: [],
        selectedCandidates: [],
        teams: [],
        roleRequests: [],
        skillRequests: [],
        audit: [],
      };
      const jobs = [];
      if (u.roles.includes("TEAM_MANAGER") || u.roles.includes("ADMIN"))
        jobs.push(
          get("/interests/manager-queue")
            .then((r) => {
              next.managerQueue = r.data || [];
            })
            .catch(() => {}),
        );
      if (u.roles.includes("TASK_MANAGER") || u.roles.includes("ADMIN"))
        jobs.push(
          get("/interests/task-manager-queue")
            .then((r) => {
              next.taskQueue = r.data || [];
            })
            .catch(() => {}),
          get("/teams")
            .then((r) => {
              next.teams = r.data || [];
            })
            .catch(() => {}),
          get("/interests/selected")
            .then((r) => {
              next.selectedCandidates = r.data || [];
            })
            .catch(() => {}),
        );
      if (u.roles.includes("ADMIN"))
        jobs.push(
          get("/auth/role-requests")
            .then((r) => {
              next.roleRequests = r.data || [];
            })
            .catch(() => {}),
          get("/skill-requests")
            .then((r) => {
              next.skillRequests = r.data || [];
            })
            .catch(() => {}),
          get("/audit?limit=100")
            .then((r) => {
              next.audit = r.data || [];
            })
            .catch(() => {}),
        );
      await Promise.all(jobs);
      setData(next);
    } catch (e) {
      if (/token|unauthorized|expired/i.test(e.message)) logout();
      else setError(e.message);
    } finally {
      setLoading(false);
      setBooting(false);
    }
  }, [token]);
  useEffect(() => {
    if (token) load();
  }, [token, load]);
  const login = async (email, password) => {
    const r = await post("/auth/login", { email, password });
    localStorage.setItem("irops-token", r.token);
    setToken(r.token);
    setUser(r.employee);
    setView("overview");
  };
  function logout() {
    localStorage.removeItem("irops-token");
    setToken(null);
    setUser(null);
    setData({
      dashboard: {},
      employees: [],
      tasks: [],
      skills: [],
      interests: [],
      managerQueue: [],
      taskQueue: [],
      selectedCandidates: [],
      teams: [],
      roleRequests: [],
      audit: [],
    });
  }
  const act = async (fn, message) => {
    try {
      await fn();
      await load();
      notify(message || "Changes saved successfully.");
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    }
  };
  if (!token) return <Auth onLogin={login} />;
  if (!user)
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <div className="brand-mark">I</div>
          <h1>Connecting to IROPS</h1>
          <p className="muted">
            {booting
              ? "Restoring your secure session…"
              : "Loading your workspace…"}
          </p>
        </div>
      </div>
    );

  const nav = [
    { id: "overview", label: "Overview", icon: LayoutDashboard, show: true },
    { id: "tasks", label: "Task marketplace", icon: Briefcase, show: true },
    { id: "my-tasks", label: "My Tasks", icon: Activity, show: true },
    {
      id: "my-interests",
      label: "My interests",
      icon: ClipboardList,
      show: true,
    },
    { id: "skills", label: "My skills", icon: Wrench, show: true },
    {
      id: "home-queue",
      label: "Home manager queue",
      icon: Check,
      show: isHome,
    },
    {
      id: "task-queue",
      label: "Task manager queue",
      icon: ShieldCheck,
      show: isTask,
    },
    {
      id: "task-admin",
      label: "Task management",
      icon: Building2,
      show: isTask,
    },
    { id: "teams", label: "Temporary teams", icon: Users, show: isTask },
    { id: "admin", label: "Administration", icon: UserRound, show: isAdmin },
    { id: "audit", label: "Audit trail", icon: FileText, show: isAdmin },
  ].filter((x) => x.show);

  const activeTitle = nav.find((x) => x.id === view)?.label || "Overview";
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark small">I</div>
          <div>
            <b>IROPS</b>
            <span>Workforce platform</span>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="avatar">{user.name?.slice(0, 1)?.toUpperCase()}</div>
          <div className="user-meta">
            <b>{user.name}</b>
            <span>{user.employeeId}</span>
          </div>
        </div>
        <nav>
          {nav.map((n) => (
            <button
              key={n.id}
              className={`nav-item ${view === n.id ? "active" : ""}`}
              onClick={() => {
                setView(n.id);
                setError("");
              }}
            >
              <n.icon size={17} />
              <span>{n.label}</span>
              <ChevronRight size={14} className="nav-arrow" />
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <span className="role-chip">
            {roles.map((r) => ROLE_LABELS[r] || r).join(" · ")}
          </span>
          <button className="nav-item" onClick={logout}>
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div>
            <p className="eyebrow">IROPS WORKSPACE</p>
            <h1>{activeTitle}</h1>
          </div>
          <div className="top-actions">
            <span className="live-dot">Live data</span>
            <button className="icon-btn" onClick={load} title="Refresh">
              <RefreshCw size={17} />
            </button>
            <div className="top-user">{user.name}</div>
          </div>
        </header>
        <div className="content-area">
          {error && (
            <div className="alert error">
              <span>{error}</span>
              <button onClick={() => setError("")}>
                <X size={16} />
              </button>
            </div>
          )}
          {loading && (
            <div className="loading-line">Syncing with IROPS server…</div>
          )}
          {view === "overview" && (
            <Overview data={data} user={user} go={setView} />
          )}
          {view === "tasks" && (
            <TaskMarketplace
              user={user}
              tasks={data.tasks}
              interests={data.interests}
              skills={data.skills}
              refresh={() => act(load, "Tasks refreshed")}
              onInterest={(taskId, note) =>
                act(
                  () => post("/interests", { taskId, employeeNote: note }),
                  "Interest submitted for home-manager review.",
                )
              }
            />
          )}
          {view === "my-interests" && (
            <MyInterests
              items={data.interests}
              onWithdraw={(id) =>
                act(
                  () => patch(`/interests/${id}/withdraw`, {}),
                  "Interest withdrawn.",
                )
              }
            />
          )}
          {view === "my-tasks" && <MyTasks items={data.interests} />}
          {view === "skills" && (
            <MySkillsPanel
              user={user}
              skills={data.skills}
              onSave={(skills) =>
                act(
                  () => patch(`/employees/${user._id}/skills`, { skills }),
                  "Skills updated.",
                )
              }
            />
          )}
          {view === "home-queue" && (
            <DecisionQueue
              title="Home Manager Review"
              items={data.managerQueue}
              stage="home"
              onDecision={(id, decision, reason) =>
                act(
                  () =>
                    patch(`/interests/${id}/home-manager-decision`, {
                      decision,
                      reason,
                    }),
                  "Home-manager decision recorded.",
                )
              }
            />
          )}
          {view === "task-queue" && (
            <DecisionQueue
              title="Task Manager Selection"
              items={data.taskQueue}
              stage="task"
              onDecision={(id, decision, reason) =>
                act(
                  () =>
                    patch(`/interests/${id}/task-manager-decision`, {
                      decision,
                      reason,
                    }),
                  "Task-manager decision recorded.",
                )
              }
            />
          )}
          {view === "task-admin" && (
            <TaskManagementPanel
              user={user}
              tasks={data.tasks}
              skills={data.skills}
              isAdmin={isAdmin}
              onCreate={(body) =>
                act(() => post("/tasks", body), "Task created.")
              }
              onUpdate={(id, body) =>
                act(() => patch(`/tasks/${id}`, body), "Task updated.")
              }
            />
          )}
          {view === "teams" && (
            <TeamsPanel
              teams={data.teams}
              tasks={data.tasks}
              employees={data.employees}
              selectedCandidates={data.selectedCandidates}
              onCreate={(body) =>
                act(() => post("/teams", body), "Temporary team created.")
              }
              onAdd={(id, employeeId) =>
                act(
                  () => post(`/teams/${id}/members`, { employeeId }),
                  "Member added to temporary team.",
                )
              }
              onRemove={(id, memberId) =>
                act(
                  () => del(`/teams/${id}/members/${memberId}`),
                  "Member removed.",
                )
              }
              onUpdate={(id, body) =>
                act(() => patch(`/teams/${id}`, body), "Team updated.")
              }
            />
          )}
          {view === "admin" && (
            <AdminPanel
              employees={data.employees}
              skills={data.skills}
              roleRequests={data.roleRequests}
              skillRequests={data.skillRequests}
              onSkillRequestApprove={(id, existingSkillId) =>
                act(
                  () =>
                    patch(`/skill-requests/${id}/approve`, {
                      existingSkillId: existingSkillId || undefined,
                    }),
                  "Skill request approved.",
                )
              }
              onSkillRequestReject={(id, reason) =>
                act(
                  () => patch(`/skill-requests/${id}/reject`, { reason }),
                  "Skill request rejected.",
                )
              }
              onCreate={(body) =>
                act(() => post("/employees", body), "Employee account created.")
              }
              onRole={(id, body) =>
                act(
                  () => patch(`/auth/role-requests/${id}`, body),
                  "Role request reviewed.",
                )
              }
              onEmployeeUpdate={(id, body) =>
                act(() => patch(`/employees/${id}`, body), "Employee updated.")
              }
              onSkillCreate={(body) =>
                act(() => post("/skills", body), "Skill created.")
              }
              onSkillDelete={(id) =>
                act(() => del(`/skills/${id}`), "Skill deleted.")
              }
            />
          )}
          {view === "audit" && <AuditPanel logs={data.audit} />}
        </div>
      </main>
      {toast && (
        <div className="toast">
          <Check size={16} />
          {toast}
        </div>
      )}
    </div>
  );
}

function SectionHead({ title, subtitle, action }) {
  return (
    <div className="section-head">
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      {action}
    </div>
  );
}
function Stat({ label, value, icon: Icon, tint = "blue" }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tint}`}>
        <Icon size={19} />
      </div>
      <div>
        <strong>{value ?? 0}</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}
function Overview({ data, user, go }) {
  const d = data.dashboard || {};
  return (
    <>
      <div className="welcome-banner">
        <div>
          <span className="eyebrow light">YOUR WORKSPACE</span>
          <h2>Good to see you, {user.name?.split(" ")[0]}.</h2>
          <p>Here is the latest activity across your IROPS workspace.</p>
        </div>
        <Activity size={42} />
      </div>
      <div className="stats-grid">
        <Stat label="Open tasks" value={d.openTasks} icon={Briefcase} />
        <Stat
          label="My interest requests"
          value={d.myRequests}
          icon={ClipboardList}
          tint="violet"
        />
        <Stat
          label="Home reviews pending"
          value={d.pendingHomeManagerReviews}
          icon={Users}
          tint="amber"
        />
        <Stat
          label="Task decisions pending"
          value={d.pendingTaskManagerDecisions}
          icon={ShieldCheck}
          tint="green"
        />
        <Stat
          label="Active temporary teams"
          value={d.activeTemporaryTeams}
          icon={Building2}
          tint="slate"
        />
      </div>
      <div className="two-col">
        <div className="panel">
          <SectionHead
            title="Quick actions"
            subtitle="Jump into your most-used workflows."
          />
          <div className="quick-grid">
            <button onClick={() => go("tasks")}>
              <Briefcase />
              <b>Browse tasks</b>
              <span>Explore opportunities</span>
            </button>
            <button onClick={() => go("my-interests")}>
              <ClipboardList />
              <b>Track interests</b>
              <span>View request progress</span>
            </button>
            {user.roles?.includes("TEAM_MANAGER") && (
              <button onClick={() => go("home-queue")}>
                <Check />
                <b>Review requests</b>
                <span>Home manager approvals</span>
              </button>
            )}
            {(user.roles?.includes("TASK_MANAGER") ||
              user.roles?.includes("ADMIN")) && (
              <button onClick={() => go("task-queue")}>
                <ShieldCheck />
                <b>Select candidates</b>
                <span>Task manager decisions</span>
              </button>
            )}
          </div>
        </div>
        <div className="panel">
          <SectionHead
            title="Account details"
            subtitle="Your registered employee profile."
          />
          <dl className="details-list">
            <div>
              <dt>Employee ID</dt>
              <dd>{user.employeeId}</dd>
            </div>
            <div>
              <dt>Department</dt>
              <dd>{user.department}</dd>
            </div>
            <div>
              <dt>Team</dt>
              <dd>{user.team}</dd>
            </div>
            <div>
              <dt>Job title</dt>
              <dd>{user.jobTitle}</dd>
            </div>
            <div>
              <dt>Access roles</dt>
              <dd>{user.roles?.map((r) => ROLE_LABELS[r] || r).join(", ")}</dd>
            </div>
          </dl>
        </div>
      </div>
    </>
  );
}
function TaskMarketplace({ user, tasks, interests, skills, onInterest }) {
  const [q, setQ] = useState("");
  const [notes, setNotes] = useState({});
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const [filters, setFilters] = useState({
    skill: "",
    proficiency: "",
    priority: "",
    durationMin: "",
    durationMax: "",
    projectManager: "",
  });

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const appliedTaskIds = new Set(
    interests
      .filter((i) =>
        [
          "PENDING_MANAGER_APPROVAL",
          "PENDING_TASK_MANAGER_DECISION",
          "SELECTED",
        ].includes(i.status),
      )
      .map((i) => idOf(i.task)),
  );

  const projectManagers = [
    ...new Map(
      tasks
        .filter((t) => t.createdBy?._id)
        .map((t) => [t.createdBy._id, t.createdBy]),
    ).values(),
  ];

  const list = tasks
    .filter((t) => {
      if (idOf(t.createdBy) === user._id) return false;

      if (!["OPEN", "IN_PROGRESS"].includes(t.status)) return false;

      if (appliedTaskIds.has(t._id)) return false;

      const searchText =
        `${t.title} ${t.department} ${t.description}`.toLowerCase();

      if (!searchText.includes(q.toLowerCase())) return false;

      if (filters.priority && t.priority !== filters.priority) return false;

      if (
        filters.projectManager &&
        idOf(t.createdBy) !== filters.projectManager
      )
        return false;

      if (filters.skill) {
        const matchingSkill = (t.requiredSkills || []).find(
          (r) => idOf(r.skill) === filters.skill,
        );

        if (!matchingSkill) return false;

        if (
          filters.proficiency &&
          matchingSkill.minimumProficiency > Number(filters.proficiency)
        )
          return false;
      } else if (filters.proficiency) {
        const hasMatchingLevel = (t.requiredSkills || []).some(
          (r) => r.minimumProficiency <= Number(filters.proficiency),
        );

        if (!hasMatchingLevel) return false;
      }

      if (filters.durationMin || filters.durationMax) {
        if (!t.startDate || !t.deadline) return false;

        const duration = Math.ceil(
          (new Date(t.deadline) - new Date(t.startDate)) /
            (1000 * 60 * 60 * 24),
        );

        if (filters.durationMin && duration < Number(filters.durationMin))
          return false;

        if (filters.durationMax && duration > Number(filters.durationMax))
          return false;
      }

      return true;
    })
    .sort((a, b) => {
      const order = { URGENT: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };

      return (
        (order[b.priority] || 0) - (order[a.priority] || 0) ||
        new Date(b.createdAt) - new Date(a.createdAt)
      );
    });

  const clearFilters = () => {
    setFilters({
      skill: "",
      proficiency: "",
      priority: "",
      durationMin: "",
      durationMax: "",
      projectManager: "",
    });
    setQ("");
  };

  return (
    <>
      <SectionHead
        title="Available opportunities"
        subtitle="Browse open assignments and express interest. Your home manager reviews your request first."
      />

      <div className="panel form-panel">
        <h3>Find the right opportunity</h3>

        <div className="searchbox">
          <Search size={16} />
          <input
            placeholder="Search tasks or departments"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <div className="grid3 mt-5">
          <SelectField
            label="Required skill"
            value={filters.skill}
            onChange={(v) => updateFilter("skill", v)}
            options={skills.map((s) => ({
              value: s._id,
              label: s.name,
            }))}
          />

          <SelectField
            label="Minimum proficiency you can meet"
            value={filters.proficiency}
            onChange={(v) => updateFilter("proficiency", v)}
            options={[1, 2, 3, 4, 5].map((n) => ({
              value: String(n),
              label: `Level ${n} (${PROF[n - 1]})`,
            }))}
          />

          <SelectField
            label="Priority"
            value={filters.priority}
            onChange={(v) => updateFilter("priority", v)}
            options={["URGENT", "HIGH", "MEDIUM", "LOW"].map((p) => ({
              value: p,
              label: p,
            }))}
          />

          <SelectField
            label="Project Manager"
            value={filters.projectManager}
            onChange={(v) => updateFilter("projectManager", v)}
            options={projectManagers.map((p) => ({
              value: p._id,
              label: p.name,
            }))}
          />

          <Field
            label="Minimum duration (days)"
            type="number"
            min="0"
            value={filters.durationMin}
            onChange={(e) => updateFilter("durationMin", e.target.value)}
          />

          <Field
            label="Maximum duration (days)"
            type="number"
            min="0"
            value={filters.durationMax}
            onChange={(e) => updateFilter("durationMax", e.target.value)}
          />
        </div>

        <div className="form-actions">
          <span className="muted">{list.length} opportunities found</span>

          <button
            className="btn secondary"
            type="button"
            onClick={clearFilters}
          >
            Clear filters
          </button>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      <div className="card-grid">
        {list.map((t) => {
          const activeStatuses = [
            "PENDING_MANAGER_APPROVAL",
            "PENDING_TASK_MANAGER_DECISION",
            "SELECTED",
          ];

          const existing = interests.find(
            (i) => idOf(i.task) === t._id && activeStatuses.includes(i.status),
          );

          const wasWithdrawn = interests.some(
            (i) => idOf(i.task) === t._id && i.status === "WITHDRAWN",
          );

          return (
            <article className="task-card" key={t._id}>
              <div className="task-top">
                <span
                  className={`badge ${t.priority?.toLowerCase() || "medium"}`}
                >
                  {t.priority || "MEDIUM"}
                </span>

                <span className="badge open">{t.status}</span>
              </div>

              <h3>{t.title}</h3>
              <p>{t.description}</p>

              <div className="task-meta">
                <span>{t.department}</span>
                <span>Team size: {t.teamSize}</span>
                <span>Project Manager: {t.createdBy?.name || "—"}</span>
                <span>Deadline: {fmtDate(t.deadline)}</span>
              </div>

              <div className="skill-chips">
                {(t.requiredSkills || []).map((r) => (
                  <span key={idOf(r.skill)}>
                    {r.skill?.name ||
                      skills.find((s) => s._id === idOf(r.skill))?.name ||
                      "Skill"}{" "}
                    · L{r.minimumProficiency}
                    {r.isMandatory ? " *" : ""}
                  </span>
                ))}
              </div>

              {existing ? (
                <div className="status-note">
                  Interest status:{" "}
                  <b>{existing.status?.replaceAll("_", " ")}</b>
                </div>
              ) : (
                <>
                  <textarea
                    placeholder="Add a short note for your home manager (optional)"
                    value={notes[t._id] || ""}
                    onChange={(e) =>
                      setNotes((p) => ({
                        ...p,
                        [t._id]: e.target.value,
                      }))
                    }
                  />

                  <button
                    className="btn primary full"
                    disabled={busy === t._id}
                    onClick={async () => {
                      setBusy(t._id);
                      setError("");

                      try {
                        await onInterest(t._id, notes[t._id] || "");
                      } catch (e) {
                        setError(e.message);
                      } finally {
                        setBusy("");
                      }
                    }}
                  >
                    {busy === t._id
                      ? "Submitting…"
                      : wasWithdrawn
                        ? "Re-apply"
                        : "Express interest"}
                  </button>
                </>
              )}
            </article>
          );
        })}

        {!list.length && (
          <Empty text="No open tasks match your search and filters." />
        )}
      </div>
    </>
  );
}
function MyInterests({ items, onWithdraw }) {
  return (
    <>
      <SectionHead
        title="My interest requests"
        subtitle="Follow each request through home-manager review and task-manager selection."
      />
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>Task</th>
              <th>Submitted</th>
              <th>Home manager</th>
              <th>Task manager</th>
              <th>Overall status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i._id}>
                <td>
                  <b>{i.task?.title || "Task"}</b>
                  <small>{i.employeeNote || ""}</small>
                </td>
                <td>{fmtDate(i.createdAt)}</td>
                <td>
                  <Status value={i.managerStatus} />
                </td>
                <td>
                  <Status value={i.taskManagerStatus} />
                </td>
                <td>
                  <Status value={i.status} />
                </td>
                <td>
                  {[
                    "PENDING_MANAGER_APPROVAL",
                    "PENDING_TASK_MANAGER_DECISION",
                    "SELECTED",
                  ].includes(i.status) && (
                    <button
                      className="btn danger small"
                      onClick={() => onWithdraw(i._id)}
                    >
                      Withdraw
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!items.length && (
          <Empty text="You have not expressed interest in any tasks yet." />
        )}
      </div>
    </>
  );
}
function MyTasks({ items }) {
  const activeItems = items.filter((i) =>
    [
      "PENDING_MANAGER_APPROVAL",
      "PENDING_TASK_MANAGER_DECISION",
      "SELECTED",
    ].includes(i.status),
  );

  const pending = activeItems.filter((i) =>
    ["PENDING_MANAGER_APPROVAL", "PENDING_TASK_MANAGER_DECISION"].includes(
      i.status,
    ),
  );

  const selected = activeItems.filter((i) => i.status === "SELECTED");

  const TaskCard = ({ item }) => (
    <article className="task-card">
      <div className="task-top">
        <span className="badge open">
          {item.status === "SELECTED" ? "IN PROGRESS" : "AWAITING APPROVAL"}
        </span>
        <Status value={item.status} />
      </div>

      <h3>{item.task?.title || "Task"}</h3>

      <div className="task-meta">
        <span>{item.task?.department}</span>
        <span>Submitted: {fmtDate(item.createdAt)}</span>
        <span>Deadline: {fmtDate(item.task?.deadline)}</span>
      </div>

      {item.employeeNote && (
        <p className="muted">Your note: {item.employeeNote}</p>
      )}
    </article>
  );

  return (
    <>
      <SectionHead
        title="My Tasks"
        subtitle="Track your active applications and accepted assignments."
      />

      <section className="panel skills-section">
        <div className="skills-section-head">
          <div>
            <h3>Awaiting Approval</h3>
            <p>Applications awaiting managerial decisions.</p>
          </div>
          <span className="count-pill">{pending.length}</span>
        </div>

        <div className="card-grid">
          {pending.map((item) => (
            <TaskCard key={item._id} item={item} />
          ))}
          {!pending.length && (
            <Empty text="No applications are awaiting approval." />
          )}
        </div>
      </section>

      <section className="panel skills-section">
        <div className="skills-section-head">
          <div>
            <h3>In Progress</h3>
            <p>Tasks accepted by the Task Manager.</p>
          </div>
          <span className="count-pill">{selected.length}</span>
        </div>

        <div className="card-grid">
          {selected.map((item) => (
            <TaskCard key={item._id} item={item} />
          ))}
          {!selected.length && <Empty text="You have no accepted tasks yet." />}
        </div>
      </section>
    </>
  );
}
function MySkillsPanel({ user, skills, onSave }) {
  const [selected, setSelected] = useState({});
  const [newProficiency, setNewProficiency] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [skillQuery, setSkillQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [suggestionError, setSuggestionError] = useState("");
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [requestMessage, setRequestMessage] = useState("");
  const [requestMatches, setRequestMatches] = useState([]);

  const [requestForm, setRequestForm] = useState({
    name: "",
    category: "",
    description: "",
    justification: "",
  });

  useEffect(() => {
    const current = {};
    (user.skills || []).forEach((item) => {
      const skillId = idOf(item.skill);
      if (skillId) current[skillId] = String(item.proficiency);
    });
    setSelected(current);
    setNewProficiency({});
  }, [user]);
  useEffect(() => {
    const query = skillQuery.trim();

    if (query.length < 2) {
      setSuggestions([]);
      setSuggestionError("");
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setSearching(true);
        setSuggestionError("");

        const response = await get(
          `/skills/suggestions?q=${encodeURIComponent(query)}`,
        );

        setSuggestions(response.data || []);
      } catch (error) {
        setSuggestions([]);
        setSuggestionError(
          error.message || "Could not fetch skill suggestions.",
        );
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [skillQuery]);

  const submitSkillRequest = async (e) => {
    e.preventDefault();

    setRequesting(true);
    setRequestMessage("");
    setRequestMatches([]);

    try {
      const response = await post("/skill-requests", requestForm);

      setRequestMessage(
        response.message || "Skill request submitted successfully.",
      );

      setRequestMatches(response.potentialMatches || []);

      setRequestForm({
        name: "",
        category: "",
        description: "",
        justification: "",
      });

      setShowRequestForm(false);
    } catch (error) {
      setRequestMessage(error.message || "Could not submit skill request.");
    } finally {
      setRequesting(false);
    }
  };

  const assignedIds = Object.keys(selected);
  const assignedSkills = skills.filter((skill) =>
    assignedIds.includes(skill._id),
  );
  const availableSkills = skills.filter(
    (skill) => !assignedIds.includes(skill._id),
  );
  const addSkill = (skillId) => {
    const proficiency = newProficiency[skillId];
    if (!proficiency) {
      setError("Choose a proficiency level before adding a skill.");
      return;
    }
    setError("");
    setSelected((prev) => ({ ...prev, [skillId]: proficiency }));
    setNewProficiency((prev) => {
      const next = { ...prev };
      delete next[skillId];
      return next;
    });
  };
  const removeSkill = (skillId) =>
    setSelected((prev) => {
      const next = { ...prev };
      delete next[skillId];
      return next;
    });
  const save = async () => {
    setBusy(true);
    setError("");
    try {
      const ok = await onSave(
        Object.entries(selected).map(([skill, proficiency]) => ({
          skill,
          proficiency: Number(proficiency),
        })),
      );
      if (ok) setError("");
    } catch (e) {
      setError(e.message || "Could not save your skills.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <SectionHead
        title="My skills"
        subtitle="Your profile skills are separate from the company skill catalogue. Add only the skills you genuinely have; proficiency is rated from 1 to 5."
        action={
          <button className="btn primary" onClick={save} disabled={busy}>
            {busy ? "Saving…" : "Save changes"}
          </button>
        }
      />
      {error && (
        <div className="alert error">
          <span>{error}</span>
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}
      <section className="panel skills-section">
        <div className="skills-section-head">
          <div>
            <h3>My Skills</h3>
            <p>Skills currently assigned to your employee profile.</p>
          </div>
          <span className="count-pill">{assignedSkills.length} added</span>
        </div>
        {assignedSkills.length ? (
          <div className="skills-list">
            {assignedSkills.map((skill) => (
              <div className="profile-skill-row" key={skill._id}>
                <div className="profile-skill-info">
                  <b>{skill.name}</b>
                  <span>{skill.category || "General"}</span>
                </div>
                <label className="proficiency-control">
                  <span>Proficiency</span>
                  <select
                    aria-label={`${skill.name} proficiency`}
                    value={selected[skill._id] || ""}
                    onChange={(e) =>
                      setSelected((prev) => ({
                        ...prev,
                        [skill._id]: e.target.value,
                      }))
                    }
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option value={n} key={n}>
                        {n} — {PROF[n - 1]}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  className="btn danger small"
                  onClick={() => removeSkill(skill._id)}
                  type="button"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        ) : (
          <Empty text="You have not added any skills to your profile yet. Add skills from the catalogue below." />
        )}
      </section>
      <section className="panel skills-section">
        <div className="skills-section-head">
          <div>
            <h3>Find a Skill</h3>
            <p>Search by skill name. We'll suggest matching company skills.</p>
          </div>
        </div>

        <input
          type="text"
          className="search-input"
          placeholder="Try Node.js, nodejs, React, or SCADA..."
          value={skillQuery}
          onChange={(e) => setSkillQuery(e.target.value)}
        />

        {searching && <p>Searching skills...</p>}

        {suggestionError && (
          <div className="alert error">{suggestionError}</div>
        )}

        {skillQuery.trim().length >= 2 &&
          !searching &&
          !suggestionError &&
          suggestions.length === 0 && (
            <p>No matching skills found in the company catalogue.</p>
          )}

        {suggestions
          .filter((skill) => !assignedIds.includes(skill._id))
          .map((skill) => (
            <article className="available-skill-card" key={skill._id}>
              <div className="available-skill-info">
                <b>{skill.name}</b>
                <span>
                  {skill.category || "General"} · {skill.matchType} match
                </span>
              </div>

              <label className="available-proficiency">
                <span>Your proficiency</span>
                <select
                  value={newProficiency[skill._id] || ""}
                  onChange={(e) =>
                    setNewProficiency((prev) => ({
                      ...prev,
                      [skill._id]: e.target.value,
                    }))
                  }
                >
                  <option value="">Choose level</option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option value={n} key={n}>
                      {n} — {PROF[n - 1]}
                    </option>
                  ))}
                </select>
              </label>

              <button
                className="btn secondary small"
                type="button"
                onClick={() => {
                  addSkill(skill._id);
                  setSkillQuery("");
                  setSuggestions([]);
                }}
                disabled={!newProficiency[skill._id]}
              >
                <Plus size={14} /> Add to My Skills
              </button>
            </article>
          ))}
        {skillQuery.trim().length >= 2 && (
          <div style={{ marginTop: "16px" }}>
            <button
              type="button"
              className="btn secondary small"
              onClick={() => {
                setRequestForm((prev) => ({
                  ...prev,
                  name: skillQuery.trim(),
                }));
                setRequestMessage("");
                setShowRequestForm(true);
              }}
            >
              <Plus size={14} /> Can't find your skill? Request a new skill
            </button>

            {showRequestForm && (
              <form
                onSubmit={submitSkillRequest}
                className="panel"
                style={{ marginTop: "16px", padding: "16px" }}
              >
                <h3>Request a New Skill</h3>
                <p>
                  Your request will be reviewed by an administrator before the
                  skill is added to the company catalogue.
                </p>

                <label>
                  Skill name
                  <input
                    className="search-input"
                    required
                    value={requestForm.name}
                    onChange={(e) =>
                      setRequestForm((prev) => ({
                        ...prev,
                        name: e.target.value,
                      }))
                    }
                    placeholder="Enter skill name"
                  />
                </label>

                <label>
                  Category
                  <input
                    className="search-input"
                    required
                    value={requestForm.category}
                    onChange={(e) =>
                      setRequestForm((prev) => ({
                        ...prev,
                        category: e.target.value,
                      }))
                    }
                    placeholder="e.g. Programming, Cloud, Automation"
                  />
                </label>

                <label>
                  Description
                  <textarea
                    className="search-input"
                    required
                    value={requestForm.description}
                    onChange={(e) =>
                      setRequestForm((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Briefly describe this skill"
                  />
                </label>

                <label>
                  Why should this skill be added?
                  <textarea
                    className="search-input"
                    required
                    value={requestForm.justification}
                    onChange={(e) =>
                      setRequestForm((prev) => ({
                        ...prev,
                        justification: e.target.value,
                      }))
                    }
                    placeholder="Explain why this skill is relevant"
                  />
                </label>

                <div
                  style={{ display: "flex", gap: "10px", marginTop: "12px" }}
                >
                  <button
                    type="submit"
                    className="btn primary"
                    disabled={requesting}
                  >
                    {requesting ? "Submitting..." : "Submit Request"}
                  </button>

                  <button
                    type="button"
                    className="btn secondary"
                    onClick={() => setShowRequestForm(false)}
                    disabled={requesting}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {requestMessage && <div className="alert">{requestMessage}</div>}
      </section>
      <section className="panel skills-section">
        <div className="skills-section-head">
          <div>
            <h3>Available Skills</h3>
            <p>
              Company skills you can add to your profile. These are not assigned
              to you until you add them.
            </p>
          </div>
          <span className="count-pill neutral">
            {availableSkills.length} available
          </span>
        </div>
        {availableSkills.length ? (
          <div className="available-skills-grid">
            {availableSkills.map((skill) => (
              <article className="available-skill-card" key={skill._id}>
                <div className="available-skill-info">
                  <b>{skill.name}</b>
                  <span>{skill.category || "General"}</span>
                </div>
                <label className="available-proficiency">
                  <span>Your proficiency</span>
                  <select
                    value={newProficiency[skill._id] || ""}
                    onChange={(e) =>
                      setNewProficiency((prev) => ({
                        ...prev,
                        [skill._id]: e.target.value,
                      }))
                    }
                  >
                    <option value="">Choose level</option>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option value={n} key={n}>
                        {n} — {PROF[n - 1]}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  className="btn secondary small"
                  type="button"
                  onClick={() => addSkill(skill._id)}
                  disabled={!newProficiency[skill._id]}
                >
                  <Plus size={14} /> Add to My Skills
                </button>
              </article>
            ))}
          </div>
        ) : (
          <Empty text="You have added every skill currently available in the company catalogue." />
        )}
      </section>
      <div className="skills-save-bar">
        <span>
          Changes are pending until you save. They will update your employee
          profile in IROPS.
        </span>
        <button className="btn primary" onClick={save} disabled={busy}>
          {busy ? "Saving…" : "Save changes"}
        </button>
      </div>
    </>
  );
}
function DecisionQueue({ title, items, stage, onDecision }) {
  const [reasons, setReasons] = useState({});
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  return (
    <>
      <SectionHead
        title={title}
        subtitle={
          stage === "home"
            ? "Review requests from employees assigned to you."
            : "Make the final selection decision for home-manager-approved candidates."
        }
      />
      {err && <div className="alert error">{err}</div>}
      <div className="queue-list">
        {items.map((i) => (
          <div className="panel queue-card" key={i._id}>
            <div className="queue-main">
              <div className="avatar">
                {i.employee?.name?.slice(0, 1) || "?"}
              </div>
              <div>
                <h3>{i.employee?.name}</h3>
                <p>
                  {i.employee?.employeeId} · {i.employee?.jobTitle} ·{" "}
                  {i.employee?.department}
                </p>
                <b>{i.task?.title}</b>
                <p className="muted">{i.employeeNote || "No note provided."}</p>
                <div className="skill-chips">
                  {(i.employee?.skills || []).map((s) => (
                    <span key={idOf(s.skill)}>
                      {s.skill?.name || "Skill"} · L{s.proficiency}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="decision-actions">
              <textarea
                placeholder={
                  stage === "home"
                    ? "Optional approval note; required for rejection"
                    : "Optional selection note; required for decline"
                }
                value={reasons[i._id] || ""}
                onChange={(e) =>
                  setReasons((p) => ({ ...p, [i._id]: e.target.value }))
                }
              />
              <div>
                <button
                  className="btn success"
                  disabled={busy === i._id}
                  onClick={async () => {
                    setBusy(i._id);
                    setErr("");
                    try {
                      await onDecision(
                        i._id,
                        stage === "home" ? "APPROVE" : "ACCEPT",
                        reasons[i._id] || "",
                      );
                    } catch (e) {
                      setErr(e.message);
                    } finally {
                      setBusy("");
                    }
                  }}
                >
                  {stage === "home" ? "Approve" : "Accept"}
                </button>
                <button
                  className="btn danger"
                  disabled={busy === i._id || !reasons[i._id]?.trim()}
                  onClick={async () => {
                    setBusy(i._id);
                    setErr("");
                    try {
                      await onDecision(
                        i._id,
                        stage === "home" ? "REJECT" : "DECLINE",
                        reasons[i._id],
                      );
                    } catch (e) {
                      setErr(e.message);
                    } finally {
                      setBusy("");
                    }
                  }}
                >
                  {stage === "home" ? "Reject" : "Decline"}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {!items.length && (
        <Empty text="There are no pending requests in this queue." />
      )}
    </>
  );
}
function TaskManagementPanel({
  user,
  tasks,
  skills,
  isAdmin,
  onCreate,
  onUpdate,
}) {
  const [show, setShow] = useState(false);
  const [matches, setMatches] = useState({});
  const [matchError, setMatchError] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "",
    objective: "",
    department: "",
    teamSize: 2,
    priority: "MEDIUM",
    deadline: "",
    requiredSkills: [],
  });
  const [error, setError] = useState("");
  const toggle = (id) =>
    setForm((p) => ({
      ...p,
      requiredSkills: p.requiredSkills.some((x) => x.skill === id)
        ? p.requiredSkills.filter((x) => x.skill !== id)
        : [
            ...p.requiredSkills,
            { skill: id, minimumProficiency: 3, isMandatory: true },
          ],
    }));
  const create = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const ok = await onCreate({
        ...form,
        teamSize: Number(form.teamSize),
        status: "OPEN",
      });
      if (!ok) return;
      setShow(false);
      setForm({
        title: "",
        description: "",
        objective: "",
        department: "",
        teamSize: 2,
        priority: "MEDIUM",
        deadline: "",
        requiredSkills: [],
      });
    } catch (err) {
      setError(err.message);
    }
  };
  return (
    <>
      <SectionHead
        title="Task management"
        subtitle="Create assignments, define mandatory skill requirements and manage task status."
        action={
          <button className="btn primary" onClick={() => setShow(!show)}>
            <Plus size={16} /> Create task
          </button>
        }
      />
      {show && (
        <form className="panel form-panel" onSubmit={create}>
          <h3>New task</h3>
          {error && <div className="alert error">{error}</div>}
          <div className="grid2">
            <Field
              label="Task title"
              value={form.title}
              onChange={(e) =>
                setForm((p) => ({ ...p, title: e.target.value }))
              }
              required
            />
            <Field
              label="Department"
              value={form.department}
              onChange={(e) =>
                setForm((p) => ({ ...p, department: e.target.value }))
              }
              required
            />
          </div>
          <Field
            label="Description"
            value={form.description}
            onChange={(e) =>
              setForm((p) => ({ ...p, description: e.target.value }))
            }
            required
          />
          <Field
            label="Objective (optional)"
            value={form.objective}
            onChange={(e) =>
              setForm((p) => ({ ...p, objective: e.target.value }))
            }
          />
          <div className="grid3">
            <Field
              label="Team size"
              type="number"
              min="1"
              max="100"
              value={form.teamSize}
              onChange={(e) =>
                setForm((p) => ({ ...p, teamSize: e.target.value }))
              }
              required
            />
            <SelectField
              label="Priority"
              value={form.priority}
              onChange={(v) => setForm((p) => ({ ...p, priority: v }))}
              options={["LOW", "MEDIUM", "HIGH", "URGENT"].map((x) => ({
                value: x,
                label: x,
              }))}
            />
            <Field
              label="Deadline"
              type="date"
              value={form.deadline}
              onChange={(e) =>
                setForm((p) => ({ ...p, deadline: e.target.value }))
              }
            />
          </div>
          <label>Required skills (select at least one)</label>
          <div className="skill-select-grid">
            {skills.map((s) => (
              <label key={s._id}>
                <input
                  type="checkbox"
                  checked={form.requiredSkills.some((x) => x.skill === s._id)}
                  onChange={() => toggle(s._id)}
                />
                {s.name}
              </label>
            ))}
          </div>
          {form.requiredSkills.map((r) => (
            <div className="skill-level" key={r.skill}>
              <span>{skills.find((s) => s._id === r.skill)?.name}</span>
              <select
                value={r.minimumProficiency}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    requiredSkills: p.requiredSkills.map((x) =>
                      x.skill === r.skill
                        ? { ...x, minimumProficiency: Number(e.target.value) }
                        : x,
                    ),
                  }))
                }
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option value={n} key={n}>
                    Minimum level {n}
                  </option>
                ))}
              </select>
            </div>
          ))}
          <div className="form-actions">
            <button className="btn primary">Save task</button>
            <button
              type="button"
              className="btn secondary"
              onClick={() => setShow(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>Task</th>
              <th>Department</th>
              <th>Priority</th>
              <th>Team size</th>
              <th>Status</th>
              <th>Change status</th>
              <th>Matching</th>
            </tr>
          </thead>
          <tbody>
            {tasks
              .filter((t) => isAdmin || idOf(t.createdBy) === user._id)
              .map((t) => (
                <tr key={t._id}>
                  <td>
                    <b>{t.title}</b>
                    <small>{t.description}</small>
                  </td>
                  <td>{t.department}</td>
                  <td>{t.priority}</td>
                  <td>{t.teamSize}</td>
                  <td>
                    <Status value={t.status} />
                  </td>
                  <td>
                    <select
                      value={t.status}
                      onChange={(e) =>
                        onUpdate(t._id, { status: e.target.value })
                      }
                    >
                      <option value="DRAFT">Draft</option>
                      <option value="OPEN">Open</option>
                      <option value="IN_PROGRESS">In progress</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>
                  </td>
                  <td>
                    <button
                      className="btn secondary small"
                      onClick={async () => {
                        setMatchError("");
                        try {
                          const r = await get(`/matching/task/${t._id}`);
                          setMatches((p) => ({ ...p, [t._id]: r.data || [] }));
                        } catch (e) {
                          setMatchError(e.message);
                        }
                      }}
                    >
                      Find matches
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
        {matchError && <div className="alert error">{matchError}</div>}
        {Object.entries(matches).map(([taskId, results]) => (
          <div className="match-results" key={taskId}>
            <h3>
              Candidate matches — {tasks.find((t) => t._id === taskId)?.title}
            </h3>
            {results.map((r) => (
              <div className="match-row" key={r.employee._id}>
                <b>{r.employee.name}</b>
                <span>
                  {r.employee.jobTitle} · {r.employee.department}
                </span>
                <Status
                  value={r.fullyQualified ? "FULLY_QUALIFIED" : "PARTIAL_MATCH"}
                />
                <strong>{r.matchPercentage}%</strong>
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
function TeamsPanel({
  teams,
  tasks,
  employees,
  selectedCandidates,
  onCreate,
  onAdd,
  onRemove,
  onUpdate,
}) {
  const [form, setForm] = useState({
    taskId: "",
    name: "",
    purpose: "",
    startDate: "",
    endDate: "",
  });
  const [members, setMembers] = useState({});
  const [error, setError] = useState("");
  const create = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const ok = await onCreate(form);
      if (!ok) return;
      setForm({
        taskId: "",
        name: "",
        purpose: "",
        startDate: "",
        endDate: "",
      });
    } catch (err) {
      setError(err.message);
    }
  };
  return (
    <>
      <SectionHead
        title="Temporary teams"
        subtitle="Form project-specific teams from candidates accepted by the Task Manager."
      />
      <form className="panel form-panel" onSubmit={create}>
        <h3>Create a temporary team</h3>
        {error && <div className="alert error">{error}</div>}
        <SelectField
          label="Task"
          value={form.taskId}
          onChange={(v) => setForm((p) => ({ ...p, taskId: v }))}
          options={tasks
            .filter((t) => ["OPEN", "IN_PROGRESS"].includes(t.status))
            .map((t) => ({ value: t._id, label: t.title }))}
          required
        />
        <div className="grid2">
          <Field
            label="Team name"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            required
          />
          <Field
            label="Purpose"
            value={form.purpose}
            onChange={(e) =>
              setForm((p) => ({ ...p, purpose: e.target.value }))
            }
          />
        </div>
        <div className="grid2">
          <Field
            label="Start date"
            type="date"
            value={form.startDate}
            onChange={(e) =>
              setForm((p) => ({ ...p, startDate: e.target.value }))
            }
          />
          <Field
            label="End date"
            type="date"
            value={form.endDate}
            onChange={(e) =>
              setForm((p) => ({ ...p, endDate: e.target.value }))
            }
          />
        </div>
        <button className="btn primary">Create team</button>
      </form>
      <div className="team-grid">
        {teams.map((team) => (
          <div className="panel team-card" key={team._id}>
            <div className="section-head">
              <div>
                <h3>{team.name}</h3>
                <p>
                  {team.task?.title} · {team.status}
                </p>
              </div>
              <button
                className="btn secondary small"
                onClick={() =>
                  onUpdate(team._id, {
                    status: team.status === "ACTIVE" ? "CLOSED" : "ACTIVE",
                  })
                }
              >
                {team.status === "ACTIVE" ? "Close team" : "Reopen"}
              </button>
            </div>
            <p className="muted">{team.purpose}</p>
            <div className="member-list">
              {team.members
                ?.filter((m) => m.status === "ACTIVE")
                .map((m) => (
                  <div key={m._id}>
                    <span>
                      {m.employee?.name} <small>{m.employee?.employeeId}</small>
                    </span>
                    <button
                      className="text-btn danger-text"
                      onClick={() => onRemove(team._id, m._id)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
            </div>
            <div className="add-member">
              <select
                value={members[team._id] || ""}
                onChange={(e) =>
                  setMembers((p) => ({ ...p, [team._id]: e.target.value }))
                }
              >
                <option value="">Select selected employee</option>
                {selectedCandidates
                  .filter(
                    (i) =>
                      idOf(i.task) === team.task?._id &&
                      !team.members?.some(
                        (m) =>
                          m.status === "ACTIVE" &&
                          idOf(m.employee) === i.employee?._id,
                      ),
                  )
                  .map((i) => (
                    <option key={i.employee?._id} value={i.employee?._id}>
                      {i.employee?.name} · {i.employee?.employeeId}
                    </option>
                  ))}
              </select>
              <button
                className="btn primary small"
                disabled={!members[team._id]}
                onClick={() => onAdd(team._id, members[team._id])}
              >
                Add member
              </button>
            </div>
          </div>
        ))}
        {!teams.length && <Empty text="No temporary teams created yet." />}
      </div>
    </>
  );
}
function AdminPanel({
  employees,
  skills,
  roleRequests,
   skillRequests,
  onSkillRequestApprove,
  onSkillRequestReject,
  onCreate,
  onRole,
  onEmployeeUpdate,
  onSkillCreate,
  onSkillDelete,
}) {
  const [form, setForm] = useState({
    employeeId: "",
    name: "",
    email: "",
    password: "",
    department: "",
    team: "",
    jobTitle: "",
    roles: ["EMPLOYEE"],
    teamManager: "",
  });
  const [error, setError] = useState("");
  const create = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const ok = await onCreate({
        ...form,
        teamManager: form.teamManager || undefined,
      });
      if (!ok) return;
      setForm({
        employeeId: "",
        name: "",
        email: "",
        password: "",
        department: "",
        team: "",
        jobTitle: "",
        roles: ["EMPLOYEE"],
        teamManager: "",
      });
    } catch (err) {
      setError(err.message);
    }
  };
  return (
    <>
      <SectionHead
        title="Administration"
        subtitle="Create employee accounts and review elevated-role requests."
      />
      <form className="panel form-panel" onSubmit={create}>
        <h3>Create employee account</h3>
        {error && <div className="alert error">{error}</div>}
        <div className="grid3">
          {[
            "employeeId",
            "name",
            "email",
            "password",
            "department",
            "team",
            "jobTitle",
          ].map((k) => (
            <Field
              key={k}
              label={k
                .replace(/([A-Z])/g, " $1")
                .replace(/^./, (s) => s.toUpperCase())}
              type={
                k === "password" ? "password" : k === "email" ? "email" : "text"
              }
              minLength={k === "password" ? 8 : undefined}
              value={form[k]}
              onChange={(e) => setForm((p) => ({ ...p, [k]: e.target.value }))}
              required
            />
          ))}
        </div>
        <SelectField
          label="Assigned Home Manager (optional)"
          value={form.teamManager}
          onChange={(v) => setForm((p) => ({ ...p, teamManager: v }))}
          options={employees
            .filter((e) => e.roles?.includes("TEAM_MANAGER"))
            .map((e) => ({
              value: e._id,
              label: `${e.name} (${e.employeeId})`,
            }))}
        />
        <button className="btn primary">Create account</button>
      </form>
      <div className="panel">
        <SectionHead
          title="Pending role requests"
          subtitle="Approve or reject employee requests for elevated access."
        />
        {roleRequests.map((e) => (
          <div className="role-request" key={e._id}>
            <div>
              <b>{e.name}</b>
              <span>
                {e.employeeId} · {e.email}
              </span>
              <small>Requested: {e.pendingRoleRequests?.join(", ")}</small>
            </div>
            <div>
              <button
                className="btn success small"
                onClick={() => onRole(e._id, { decision: "APPROVE" })}
              >
                Approve
              </button>
              <button
                className="btn danger small"
                onClick={() => onRole(e._id, { decision: "REJECT" })}
              >
                Reject
              </button>
            </div>
          </div>
        ))}
        {!roleRequests.length && <Empty text="No pending role requests." />}
      </div>
      <div className="panel table-wrap">
        <SectionHead
          title="Employee directory"
          subtitle={`${employees.length} registered employees`}
        />
        <table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Department / Team</th>
              <th>Job title</th>
              <th>Roles</th>
              <th>Status</th>
              <th>Access</th>
            </tr>
          </thead>
          <tbody>
            {employees.map((e) => (
              <tr key={e._id}>
                <td>
                  <b>{e.name}</b>
                  <small>
                    {e.employeeId} · {e.email}
                  </small>
                </td>
                <td>
                  {e.department} / {e.team}
                </td>
                <td>{e.jobTitle}</td>
                <td>{e.roles?.join(", ")}</td>
                <td>{e.isActive ? "Active" : "Inactive"}</td>
                <td>
                  <button
                    className={`btn small ${e.isActive ? "danger" : "success"}`}
                    onClick={() =>
                      onEmployeeUpdate(e._id, { isActive: !e.isActive })
                    }
                  >
                    {e.isActive ? "Deactivate" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="panel">
        <SectionHead
          title="Skill catalogue"
          subtitle="Maintain skills available for employee profiles and task requirements."
        />
        <SkillCatalog
          skills={skills}
          onCreate={onSkillCreate}
          onDelete={onSkillDelete}
        />
      </div>
    </>
  );
}
function SkillCatalog({ skills, onCreate, onDelete }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [error, setError] = useState("");
  return (
    <>
      <form
        className="grid2"
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          const ok = await onCreate({ name, category });
          if (ok) {
            setName("");
            setCategory("");
          }
        }}
      >
        <Field
          label="Skill name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <Field
          label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          required
        />
        <div>
          <button className="btn primary">Add skill</button>
        </div>
      </form>
      {error && <div className="alert error">{error}</div>}
      <div className="skill-select-grid">
        {skills.map((s) => (
          <span className="skill-chip-admin" key={s._id}>
            {s.name} · {s.category}
            <button
              className="text-btn danger-text"
              onClick={() => onDelete(s._id)}
            >
              Delete
            </button>
          </span>
        ))}
      </div>
    </>
  );
}
function AuditPanel({ logs }) {
  return (
    <>
      <SectionHead
        title="Audit trail"
        subtitle="Administrative record of security-sensitive and workflow actions."
      />
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Entity</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l._id}>
                <td>{new Date(l.createdAt).toLocaleString()}</td>
                <td>{l.actor?.name || "—"}</td>
                <td>
                  <b>{l.action}</b>
                </td>
                <td>{l.entityType}</td>
                <td>{l.reason || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!logs.length && <Empty text="No audit records returned." />}
      </div>
    </>
  );
}
function Status({ value }) {
  const v = String(value || "PENDING").replaceAll("_", " ");
  return (
    <span
      className={`badge status-${String(value || "pending").toLowerCase()}`}
    >
      {v}
    </span>
  );
}
function Empty({ text }) {
  return (
    <div className="empty-state">
      <ClipboardList size={27} />
      <p>{text}</p>
    </div>
  );
}
