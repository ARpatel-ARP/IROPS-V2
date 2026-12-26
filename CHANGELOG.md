# IROPS V2 — Release notes

## V2 finalization updates

- Added employee-submitted skill requests with normalized-name and Levenshtein fuzzy duplicate checks.
- Added administrator review controls to approve a requested skill as new, link it to an existing catalogue skill, or reject it with a reason.
- Added employee skill-request history and persisted in-app notifications for interest, selection, skill-review, assignment-removal, and task-close events.
- Added marketplace recommendations based on department and skill overlap, with search, department, priority, skill, proficiency, task-manager, and duration filters.
- Added re-apply support after withdrawal, rejection, task-manager decline, or removal from a temporary team.
- Added an 8-hour/day availability engine. Task allocations default to 4 hours per employee per day; overlapping selected assignments are checked before final selection.
- Added availability information to employee overview, Home Manager and Task Manager queues, and Task Manager candidate matching results.
- Synchronized Task Manager selections into temporary teams automatically and enforced task capacity across all temporary teams for that task.
- Removing a temporary-team member now releases their assignment allocation and notifies the employee.
- Added task progress (0–100), deadline/workload fields, and automatic team closure and assignment completion/cancellation when a task closes.
- Refreshed form, table, card, notification, and responsive layout styling for more consistent UI sizing and spacing.
- Added server environment template, syntax-check script, and skill-matching unit tests.

## Validation

- `server`: syntax check passed for 41 JavaScript files.
- `server`: 3 unit tests passed.
- `client`: JSX/JavaScript source parsed successfully with TypeScript's JSX parser.
- Full Vite production build was not run because npm registry DNS resolution was unavailable in the packaging environment.
- Live MongoDB/API/browser end-to-end tests remain to be run after the user configures `.env` files.
