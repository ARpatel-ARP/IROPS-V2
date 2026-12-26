# IROPS Backend

Express + MongoDB backend for the IROPS employee-skill-task workflow. The existing React/Vite client is preserved.

## Requirements
- Node.js 20+ (recommended)
- MongoDB 6+ (local or hosted)

## Setup
1. `cd server`
2. `npm install`
3. Copy `.env.example` to `.env`. Set `MONGO_URI` and generate a private random `JWT_SECRET` (32+ characters). Never commit `.env`.
4. `npm run dev` (or `npm start`). API defaults to `http://localhost:5000`.

## Account registration and first administrator

### Employee self-registration
`POST /api/auth/register` is public. Employees register using their employee ID, name, email, department, team, job title, and password. Every self-registered account receives only the `EMPLOYEE` role. A user may request `TEAM_MANAGER` and/or `TASK_MANAGER`; these are stored in `pendingRoleRequests` and do not grant permissions until an ADMIN approves them. The API never accepts `roles`, `isActive`, or `ADMIN` from the registration payload.

For this prototype, registration accepts the submitted employee details without corporate-directory or email-OTP verification. Before production deployment, integrate Rockwell's identity provider/SSO or an email/domain verification process so a person cannot impersonate an employee by entering another person's employee ID.

### First administrator
The first administrator is provisioned once by a trusted operator using the CLI script (not public registration):
1. Set the `BOOTSTRAP_ADMIN_*` values in `server/.env`. Use a unique password of at least 12 characters.
2. Run `npm run bootstrap-admin` from the `server` directory.
3. Remove the `BOOTSTRAP_ADMIN_*` values from `.env` after success.
4. The script refuses to run if an ADMIN already exists. Subsequent user/role administration is performed by an authenticated ADMIN.

Never commit `.env` or share the bootstrap password. Existing employee documents are not changed by this script.

## Authentication
`POST /api/auth/login` with `{ "email": "...", "password": "..." }` returns a JWT. Send it on protected requests as `Authorization: Bearer <token>`. `GET /api/auth/me` returns the current employee.

Roles: `EMPLOYEE`, `TEAM_MANAGER`, `TASK_MANAGER`, `ADMIN`. A user may hold multiple roles. `TEAM_HEAD` in business terminology maps to the existing `TEAM_MANAGER` permission because that role owns the home-team approval step. Elevated roles are requests, not self-assigned privileges. The server checks roles and ownership; frontend button visibility is not security.

## Main API
All routes are prefixed with `/api`. Unless stated, routes require a valid bearer token.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Self-register as EMPLOYEE; optional elevated-role request |
| POST | `/auth/login` | Public | Login |
| GET | `/auth/me` | Any authenticated | Current user |
| GET | `/auth/role-requests` | Admin | List pending elevated-role requests |
| PATCH | `/auth/role-requests/:employeeId` | Admin | Approve/reject selected pending roles |
| GET/POST | `/skills` | Authenticated / Admin | List or create skill catalogue entries |
| PATCH/DELETE | `/skills/:id` | Admin | Update/delete unused skill |
| GET | `/employees` | Any authenticated user | Directory with search/team/department filters |
| GET | `/employees/:id` | Authenticated | Employee profile |
| POST | `/employees` | Admin | Create employee |
| PATCH | `/employees/:id` | Admin | Update employee and role/team mapping |
| PATCH | `/employees/:id/skills` | Self or Admin | Replace employee skill profile |
| GET/POST | `/tasks` | Authenticated / Task manager or Admin | List/create tasks |
| GET/PATCH | `/tasks/:id` | Authenticated / Owner or Admin | Read/update task |
| GET | `/matching/task/:taskId` | Task manager or Admin | Explainable full/partial skill matching |
| POST | `/interests` | Employee | Express interest (starts home-manager review) |
| GET | `/interests/mine` | Authenticated | Own requests and history |
| GET | `/interests/manager-queue` | Team manager/Admin | Home-manager review queue |
| PATCH | `/interests/:id/home-manager-decision` | Assigned manager/Admin | `{ decision: "APPROVE"|"REJECT", reason }` |
| GET | `/interests/task-manager-queue` | Task manager/Admin | Approved candidates for owned tasks |
| PATCH | `/interests/:id/task-manager-decision` | Task manager/Admin | `{ decision: "ACCEPT"|"DECLINE", reason }` |
| PATCH | `/interests/:id/withdraw` | Request owner | Withdraw eligible request |
| GET/POST | `/teams` | Task manager/Admin | List/create temporary teams |
| PATCH | `/teams/:id` | Task owner/Admin | Update team/close it |
| POST | `/teams/:id/members` | Task owner/Admin | Add accepted candidate `{ employeeId }` |
| DELETE | `/teams/:id/members/:memberId` | Task owner/Admin | Remove membership (history retained) |
| GET | `/dashboard` | Authenticated | Role-oriented counts and recent activity |
| GET | `/audit` | Admin | Audit history; optional `entityType`, `entityId`, `limit` |
| GET | `/health`, `/health/db` | Public | Service/database health |

## Workflow and rules
1. Employee interest creates `PENDING_MANAGER_APPROVAL`. Duplicate employee/task interests are rejected.
2. Only the employee's mapped home manager (or Admin) can approve/reject. Rejection requires a reason.
3. Only approved requests enter `PENDING_TASK_MANAGER_DECISION`. The task owner makes the final decision; decline requires a reason.
4. Only `SELECTED` candidates can be added to a temporary team. Duplicate active membership and team-size overflow are rejected.
5. Decisions and significant task/team changes are timestamped in decision history and/or the audit log.
6. Matching is deterministic: each mandatory skill must meet its minimum proficiency for full qualification. Results include per-skill gaps and a percentage; matching never changes workflow status.

## Proficiency scale
1 Basic awareness · 2 Beginner · 3 Working proficiency · 4 Advanced · 5 Expert.

## Additional V2 endpoints and behavior
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/skill-requests` | Authenticated | Request a skill missing from the catalogue; normalized/fuzzy matching flags likely duplicates |
| GET | `/skill-requests/mine` | Authenticated | View the current employee's skill request history |
| GET | `/skill-requests` | Admin | Review pending and historical skill requests |
| PATCH | `/skill-requests/:id/approve` | Admin | Create a new catalogue skill or link the request to an existing skill |
| PATCH | `/skill-requests/:id/reject` | Admin | Reject with a reason |
| GET | `/employees/availability/me` | Authenticated | Current 8-hour-day availability summary |
| GET | `/notifications` | Authenticated | List the current employee's notifications |
| PATCH | `/notifications/:id/read` | Owner | Mark one notification as read |
| PATCH | `/notifications/read-all` | Owner | Mark all notifications as read |

Task records include `allocationHoursPerDay` (default 4, maximum 8) and `progress` (0–100). Task Manager acceptance checks overlapping selected assignments and task team capacity, then synchronizes the selected employee into the task's temporary team. Removing a team member releases their selected assignment. Progress 100 marks the task completed; completing or cancelling a task closes its teams and updates selected assignments.

The React/Vite client in `client/` is integrated with these APIs. Run `npm run check` in `server/` for JavaScript syntax validation and `npm run build` in `client/` for the production frontend build. Live end-to-end testing against your own MongoDB and deployment environment is still required; this package is not a production security certification.
