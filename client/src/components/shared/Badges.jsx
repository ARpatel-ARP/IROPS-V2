import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
const proficiencyColors = {
    Beginner: 'bg-blue-50 text-blue-700 border border-blue-200',
    Intermediate: 'bg-teal-50 text-teal-700 border border-teal-200',
    Advanced: 'bg-amber-50 text-amber-700 border border-amber-200',
    Expert: 'bg-rose-50 text-rose-700 border border-rose-200',
};
const taskStatusColors = {
    Open: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    'In Progress': 'bg-amber-50 text-amber-700 border border-amber-200',
    Completed: 'bg-gray-100 text-gray-600 border border-gray-200',
};
const interestStatusColors = {
    Interested: 'bg-blue-50 text-blue-700 border border-blue-200',
    Selected: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    'Not Selected': 'bg-rose-50 text-rose-700 border border-rose-200',
};
export function ProficiencyBadge({ level }) {
    return (_jsx("span", { className: `inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${proficiencyColors[level]}`, children: level }));
}
export function TaskStatusBadge({ status }) {
    return (_jsx("span", { className: `inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${taskStatusColors[status]}`, children: status }));
}
export function InterestStatusBadge({ status }) {
    return (_jsx("span", { className: `inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${interestStatusColors[status]}`, children: status }));
}
export function MatchBadge({ full, matched, total }) {
    const cls = full
        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
        : matched > 0
            ? 'bg-amber-50 text-amber-700 border border-amber-200'
            : 'bg-gray-100 text-gray-600 border border-gray-200';
    const label = full ? 'Full Match' : matched > 0 ? 'Partial Match' : 'No Match';
    return (_jsxs("span", { className: `inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`, children: [label, " (", matched, "/", total, ")"] }));
}
