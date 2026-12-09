# IROPS — Integrated JavaScript application

This package combines the supplied Bolt React prototype with the supplied Express/MongoDB backend. The frontend source has been converted from TypeScript/TSX to JavaScript/JSX. No original Git history, `.env` secrets, `node_modules`, or build output is included.

## Structure

- `client/` — Vite + React JavaScript frontend.
- `server/` — supplied Express/Mongoose backend, plus a selected-candidate read endpoint used by the temporary-team UI.

## Run locally

### Backend

1. Open a terminal in `server/`.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL`.
4. Run `npm run dev`.

### Frontend

1. Open another terminal in `client/`.
2. Run `npm install`.
3. Copy `.env.example` to `.env` (change `VITE_API_URL` if the API is hosted elsewhere).
4. Run `npm run dev` and open the Vite URL shown in the terminal.

The frontend defaults to `http://localhost:5000/api`.

## Frontend-to-backend integration map

| Frontend area | API integration |
|---|---|
| Sign in / self-registration | `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me` |
| Overview | `GET /api/dashboard` |
| Task marketplace | `GET /api/tasks`, `POST /api/interests` |
| My interests / withdraw | `GET /api/interests/mine`, `PATCH /api/interests/:id/withdraw` |
| Skill profile | `GET /api/skills`, `PATCH /api/employees/:id/skills` |
| Home Manager queue | `GET /api/interests/manager-queue`, `PATCH /api/interests/:id/home-manager-decision` |
| Task Manager queue | `GET /api/interests/task-manager-queue`, `PATCH /api/interests/:id/task-manager-decision` |
| Task management and matching | `GET/POST /api/tasks`, `PATCH /api/tasks/:id`, `GET /api/matching/task/:taskId` |
| Temporary teams | `GET/POST /api/teams`, `POST /api/teams/:id/members`, `DELETE /api/teams/:id/members/:memberId`, `PATCH /api/teams/:id` |
| Admin | `GET/POST /api/employees`, `GET /api/auth/role-requests`, `PATCH /api/auth/role-requests/:employeeId` |
| Audit | `GET /api/audit` |

The selected-candidate list used by the temporary-team member selector is exposed through the added `GET /api/interests/selected` endpoint. It is restricted to `TASK_MANAGER` and `ADMIN` and returns selected candidates only for tasks created by the requester (or all tasks for ADMIN).

## Important behavior / known scope

- The frontend uses the real API and does not use the Bolt sample-data store for its active application flow.
- Registration creates an `EMPLOYEE` account. Elevated roles remain pending until an administrator approves them.
- Employee interest requires an assigned active Home Manager; the UI surfaces the backend validation message if that assignment is missing.
- Task Manager decisions require the Task Manager who created the task, unless the caller is ADMIN.
- Team membership is only allowed for employees whose interest is `SELECTED`; the backend enforces this and enforces the task team-size limit.
- Employee directory creation is available to ADMIN and requires a password, matching the supplied backend implementation.
- Task status updates are performed via the task API. Creating a temporary team does not automatically change task status in the supplied backend.

## Validation performed during packaging

- Converted frontend `.ts` / `.tsx` source files to `.js` / `.jsx`.
- Updated the Vite entry point and removed TypeScript-only build scripts/dependencies from `client/package.json`.
- Checked server JavaScript syntax with Node's parser and checked frontend JSX transpilation.
- A live end-to-end browser test against your Atlas database was not run from this packaging environment. Please run the local smoke tests below before deployment.

## Recommended smoke test

1. Sign in with an existing test account.
2. Confirm dashboard, task list, skills and My Interests load.
3. As an employee, submit interest to a task (employee must have an assigned Home Manager).
4. Sign in as that Home Manager and approve/reject from Home Manager Review.
5. Sign in as the task creator with `TASK_MANAGER` or as ADMIN and accept/decline from Task Manager Selection.
6. Create a temporary team, add the selected candidate, and verify the team member appears.
7. As ADMIN, create an employee, review a role request and inspect the audit trail.
