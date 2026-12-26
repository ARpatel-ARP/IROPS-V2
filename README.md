# IROPS — Integrated Resource & Operations Planning System

IROPS is a JavaScript MERN application for employee skills, task discovery, two-stage approvals, project assignments, temporary teams, availability and progress tracking.

## Project structure
- `client/` — React 18 + Vite frontend.
- `server/` — Express 5 + Mongoose API.

## Prerequisites
- Node.js 20 or newer (Node 22 recommended).
- MongoDB 6+ (local or MongoDB Atlas).

## 1. Configure and start the backend
Open PowerShell in the project root:
```powershell
cd server
Copy-Item .env.example .env
npm install
```
Edit `server/.env` and set `MONGO_URI`, a unique `JWT_SECRET` (32+ random characters), and `CLIENT_URL`. Then run:
```powershell
npm run check
npm test
npm run dev
```
The API listens on `http://localhost:5000` by default. For a first installation, bootstrap the first administrator using the optional `BOOTSTRAP_ADMIN_*` values in `.env` and `npm run bootstrap-admin`; remove those bootstrap values after success.

## 2. Configure and start the frontend
Open a second PowerShell terminal in the project root:
```powershell
cd client
Copy-Item .env.example .env
npm install
```
The default `VITE_API_URL` is `http://localhost:5000/api`. Start the app:
```powershell
npm run build
npm run dev
```
Open the local Vite URL shown in the terminal (normally `http://localhost:5173`).

## Core workflow
1. An employee maintains their skill profile and can request a skill missing from the catalogue. Name normalization and fuzzy matching flag likely duplicates for admin review; employees can track request status and administrators can link a request to an existing skill or approve it as new.
2. An employee applies to an open or in-progress task. Their assigned Home Manager approves or rejects the request.
3. The task owner (Task Manager) makes the final selection. Selection checks task capacity and the employee's overlapping daily workload.
4. Accepted employees are automatically synchronized into the task's temporary team. Managers can also create/manage project teams and remove memberships.
5. Task Managers update task progress and status. Notifications are generated for key workflow events; audit records are retained for administrative review.

## Availability rule
Each task has an `allocationHoursPerDay` value per assigned employee (default 4 hours). IROPS uses an 8-hour workday. When a Task Manager accepts an employee, the backend sums that employee's already-selected assignments with overlapping task dates. The new assignment is blocked if the combined daily allocation exceeds 8 hours. The Home Manager and Task Manager queues display the calculated availability.

## Roles
- `EMPLOYEE` — profile, skills, task marketplace, applications and notifications.
- `TEAM_MANAGER` — reviews applications from employees assigned to them as Home Manager.
- `TASK_MANAGER` — creates tasks, reviews approved candidates, manages teams and progress.
- `ADMIN` — employee/role/skill administration, skill request review and audit access.

Self-registration grants only `EMPLOYEE`. Elevated roles must be approved by an administrator. The backend enforces role and ownership checks independently of frontend visibility.

## Important environment and security notes
- Never commit `.env` files or real secrets.
- `VITE_API_URL` is public frontend configuration; never place database credentials or JWT signing secrets in the client environment.
- Registration in this prototype does not verify corporate identity. Integrate the organization's SSO or email/domain verification before production use.
- Server JavaScript syntax and the pure skill-matching unit tests have been checked locally. The frontend JSX has been parsed, but a full Vite production build could not be run here because the npm registry was unreachable in this environment. Run `npm run build` after installing client dependencies. A live end-to-end test against your MongoDB/Atlas data and deployment environment is still required.
