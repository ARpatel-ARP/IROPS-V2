import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import { matchEmployeeToRequirements } from '@/utils/matching';
import { TaskStatusBadge, InterestStatusBadge, ProficiencyBadge } from '@/components/shared/Badges';
import { Modal } from '@/components/shared/Modal';
import { Select } from '@/components/shared/UI';
import { EmptyState } from '@/components/shared/UI';
import { ClipboardList, CheckCircle2, XCircle, Users, Eye } from 'lucide-react';
export function TaskManagement() {
    const { data, updateTaskStatus, setInterestStatus, showToast } = useApp();
    const [statusFilter, setStatusFilter] = useState('All');
    const [selectedTask, setSelectedTask] = useState(null);
    const filteredTasks = useMemo(() => {
        if (statusFilter === 'All')
            return data.tasks;
        return data.tasks.filter((t) => t.status === statusFilter);
    }, [data.tasks, statusFilter]);
    function getTaskInterests(taskId) {
        return data.interests.filter((i) => i.taskId === taskId);
    }
    function getEmployee(empId) {
        return data.employees.find((e) => e.id === empId);
    }
    function handleStatusChange(taskId, status) {
        updateTaskStatus(taskId, status);
        showToast(`Task status changed to "${status}"`);
        setSelectedTask(null);
    }
    function handleInterestDecision(interestId, status) {
        setInterestStatus(interestId, status);
        showToast(`Employee marked as ${status}`);
    }
    return (_jsxs("div", { className: "space-y-5", children: [_jsxs("div", { children: [_jsx("h3", { className: "text-lg font-semibold text-slate-800", children: "Task Management" }), _jsx("p", { className: "text-sm text-gray-500 mt-0.5", children: "Review tasks, see interested employees, and make selection decisions." })] }), _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "inline-flex rounded-lg border border-gray-200 bg-gray-50 p-1", children: ['All', 'Open', 'In Progress', 'Completed'].map((s) => (_jsx("button", { onClick: () => setStatusFilter(s), className: `rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${statusFilter === s ? 'bg-white text-slate-800 shadow-sm' : 'text-gray-500 hover:text-slate-700'}`, children: s }, s))) }), _jsxs("span", { className: "text-sm text-gray-400 ml-auto", children: [filteredTasks.length, " task", filteredTasks.length !== 1 ? 's' : ''] })] }), filteredTasks.length === 0 ? (_jsx(EmptyState, { icon: _jsx(ClipboardList, { className: "h-8 w-8" }), title: "No tasks found", description: "No tasks match the current filter." })) : (_jsx("div", { className: "space-y-3", children: filteredTasks.map((task) => {
                    const interests = getTaskInterests(task.id);
                    const selectedCount = interests.filter((i) => i.status === 'Selected').length;
                    return (_jsx("div", { className: "rounded-xl border border-gray-200 bg-white p-5", children: _jsxs("div", { className: "flex flex-col sm:flex-row sm:items-start justify-between gap-3", children: [_jsxs("div", { className: "flex-1 min-w-0", children: [_jsxs("div", { className: "flex items-center gap-2 mb-1", children: [_jsx("h4", { className: "text-sm font-semibold text-slate-800", children: task.title }), _jsx(TaskStatusBadge, { status: task.status })] }), _jsx("p", { className: "text-sm text-gray-500 line-clamp-2", children: task.description }), _jsxs("div", { className: "flex flex-wrap items-center gap-3 mt-2 text-xs text-gray-400", children: [_jsx("span", { children: task.team }), _jsxs("span", { children: ["\u00B7 ", task.estimatedDuration] }), _jsxs("span", { className: "inline-flex items-center gap-1", children: [_jsx(Users, { className: "h-3 w-3" }), " ", interests.length, " interested", selectedCount > 0 && ` · ${selectedCount} selected`] })] })] }), _jsxs("div", { className: "flex items-center gap-2 flex-shrink-0", children: [_jsx("div", { className: "w-40", children: _jsx(Select, { value: task.status, onChange: (v) => handleStatusChange(task.id, v), options: [
                                                    { value: 'Open', label: 'Open' },
                                                    { value: 'In Progress', label: 'In Progress' },
                                                    { value: 'Completed', label: 'Completed' },
                                                ] }) }), _jsxs("button", { onClick: () => setSelectedTask(task), className: "rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700 transition-colors", children: [_jsx(Eye, { className: "inline h-3.5 w-3.5 mr-1" }), " Manage"] })] })] }) }, task.id));
                }) })), _jsx(Modal, { open: !!selectedTask, onClose: () => setSelectedTask(null), title: "Manage Task", size: "lg", children: selectedTask && (_jsx(TaskManageDetail, { task: selectedTask, interests: getTaskInterests(selectedTask.id), getEmployee: getEmployee, onStatusChange: (s) => handleStatusChange(selectedTask.id, s), onInterestDecision: handleInterestDecision })) })] }));
}
function TaskManageDetail({ task, interests, getEmployee, onStatusChange, onInterestDecision, }) {
    return (_jsxs("div", { className: "space-y-5", children: [_jsxs("div", { children: [_jsxs("div", { className: "flex items-center gap-2 mb-2", children: [_jsx(TaskStatusBadge, { status: task.status }), _jsxs("span", { className: "text-xs text-gray-400", children: [task.team, " \u00B7 ", task.estimatedDuration] })] }), _jsx("h4", { className: "text-lg font-semibold text-slate-800", children: task.title }), _jsx("p", { className: "mt-2 text-sm text-gray-600", children: task.description })] }), _jsxs("div", { children: [_jsx("p", { className: "text-sm font-semibold text-slate-700 mb-2", children: "Required Skills" }), _jsx("div", { className: "flex flex-wrap gap-1.5", children: task.requiredSkills.map((rs) => (_jsxs("span", { className: "inline-flex items-center rounded-md bg-gray-50 px-2 py-1 text-xs font-medium text-slate-700 border border-gray-200", children: [rs.skillName, " ", _jsxs("span", { className: "text-gray-400 ml-1", children: ["\u00B7 ", rs.minProficiency] })] }, rs.skillName))) })] }), _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("label", { className: "text-sm font-medium text-slate-700", children: "Task Status:" }), _jsx("div", { className: "w-44", children: _jsx(Select, { value: task.status, onChange: (v) => onStatusChange(v), options: [
                                { value: 'Open', label: 'Open' },
                                { value: 'In Progress', label: 'In Progress' },
                                { value: 'Completed', label: 'Completed' },
                            ] }) })] }), _jsxs("div", { className: "border-t border-gray-100 pt-4", children: [_jsxs("p", { className: "text-sm font-semibold text-slate-700 mb-3", children: ["Employees Who Expressed Interest (", interests.length, ")"] }), interests.length === 0 ? (_jsxs("div", { className: "rounded-lg bg-gray-50 px-4 py-8 text-center", children: [_jsx(Users, { className: "mx-auto h-8 w-8 text-gray-300 mb-2" }), _jsx("p", { className: "text-sm text-gray-500", children: "No employees have expressed interest in this task yet." })] })) : (_jsx("div", { className: "space-y-3", children: interests.map((interest) => {
                            const emp = getEmployee(interest.employeeId);
                            if (!emp)
                                return null;
                            const match = matchEmployeeToRequirements(emp, task.requiredSkills);
                            return (_jsx("div", { className: "rounded-lg border border-gray-200 p-4", children: _jsxs("div", { className: "flex items-start justify-between gap-3", children: [_jsxs("div", { className: "flex-1 min-w-0", children: [_jsxs("div", { className: "flex items-center gap-2 mb-1", children: [_jsx("p", { className: "text-sm font-semibold text-slate-800", children: emp.name }), _jsx(InterestStatusBadge, { status: interest.status })] }), _jsxs("p", { className: "text-xs text-gray-400 mb-2", children: [emp.role, " \u00B7 ", emp.team] }), _jsx("div", { className: "space-y-1", children: match.skillMatches.map((sm) => (_jsxs("div", { className: "flex items-center gap-2 text-xs", children: [sm.met ? _jsx(CheckCircle2, { className: "h-3.5 w-3.5 text-emerald-500 flex-shrink-0" }) : _jsx(XCircle, { className: "h-3.5 w-3.5 text-rose-400 flex-shrink-0" }), _jsx("span", { className: "font-medium text-slate-700", children: sm.skillName }), _jsxs("span", { className: "text-gray-400", children: ["needs ", sm.required] }), sm.employeeProficiency ? _jsx(ProficiencyBadge, { level: sm.employeeProficiency }) : _jsx("span", { className: "text-gray-400", children: "not listed" })] }, sm.skillName))) }), _jsx("p", { className: "mt-2 text-xs text-gray-500", children: match.fullMatch ? 'Meets all requirements.' : `Matches ${match.matchedCount}/${match.totalRequired} skills.` })] }), _jsxs("div", { className: "flex flex-col gap-1.5 flex-shrink-0", children: [_jsxs("button", { onClick: () => onInterestDecision(interest.id, 'Selected'), disabled: interest.status === 'Selected', className: `rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${interest.status === 'Selected'
                                                        ? 'bg-emerald-100 text-emerald-700 cursor-default'
                                                        : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`, children: [_jsx(CheckCircle2, { className: "inline h-3.5 w-3.5 mr-1" }), " Select"] }), _jsxs("button", { onClick: () => onInterestDecision(interest.id, 'Not Selected'), disabled: interest.status === 'Not Selected', className: `rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${interest.status === 'Not Selected'
                                                        ? 'bg-rose-100 text-rose-700 cursor-default'
                                                        : 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'}`, children: [_jsx(XCircle, { className: "inline h-3.5 w-3.5 mr-1" }), " Decline"] })] })] }) }, interest.id));
                        }) }))] })] }));
}
