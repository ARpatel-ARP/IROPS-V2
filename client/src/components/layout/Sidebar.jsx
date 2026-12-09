import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useApp } from '@/context/AppContext';
import { LayoutDashboard, Award, KanbanSquare, Users, ClipboardList, Briefcase, User, RotateCcw, } from 'lucide-react';
export function Sidebar({ view, onNavigate, collapsed, onClose }) {
    const { role, resetData } = useApp();
    const employeeNav = [
        { key: 'overview', label: 'Overview', icon: LayoutDashboard },
        { key: 'my-skills', label: 'My Skills', icon: Award },
        { key: 'task-board', label: 'Task Board', icon: KanbanSquare },
        { key: 'my-contributions', label: 'My Contributions', icon: ClipboardList },
    ];
    const managerNav = [
        { key: 'overview', label: 'Overview', icon: LayoutDashboard },
        { key: 'task-board', label: 'Create Task', icon: Briefcase },
        { key: 'find-employees', label: 'Find Employees', icon: Users },
        { key: 'my-contributions', label: 'Task Management', icon: ClipboardList },
    ];
    const nav = role === 'manager' ? managerNav : employeeNav;
    return (_jsxs(_Fragment, { children: [collapsed && (_jsx("div", { className: "fixed inset-0 z-30 bg-slate-900/30 lg:hidden", onClick: onClose })), _jsxs("aside", { className: `fixed lg:static inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-gray-200 bg-white transition-transform duration-200 ${collapsed ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`, children: [_jsxs("div", { className: "flex items-center gap-2.5 px-5 py-5 border-b border-gray-200", children: [_jsx("div", { className: "flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-white", children: _jsx(Briefcase, { className: "h-5 w-5" }) }), _jsxs("div", { children: [_jsx("h1", { className: "text-sm font-bold tracking-tight text-slate-800", children: "IROPS" }), _jsx("p", { className: "text-[10px] text-gray-500 leading-tight", children: "Resource & Operations Planning" })] })] }), _jsxs("nav", { className: "flex-1 px-3 py-4 space-y-1", children: [_jsxs("p", { className: "px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400", children: [role === 'manager' ? 'Manager' : 'Employee', " Menu"] }), nav.map((item) => {
                                const Icon = item.icon;
                                const active = view === item.key;
                                return (_jsxs("button", { onClick: () => {
                                        onNavigate(item.key);
                                        onClose();
                                    }, className: `flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${active
                                        ? 'bg-slate-100 text-slate-900'
                                        : 'text-gray-600 hover:bg-gray-50 hover:text-slate-800'}`, children: [_jsx(Icon, { className: `h-4.5 w-4.5 ${active ? 'text-slate-700' : 'text-gray-400'}` }), item.label] }, item.key));
                            })] }), _jsxs("div", { className: "border-t border-gray-200 px-3 py-4 space-y-2", children: [_jsxs("button", { onClick: resetData, className: "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-500 hover:bg-gray-50 hover:text-slate-700 transition-colors", children: [_jsx(RotateCcw, { className: "h-4 w-4 text-gray-400" }), "Reset Sample Data"] }), _jsxs("div", { className: "flex items-center gap-2 px-3 pt-2 text-[10px] text-gray-400", children: [_jsx(User, { className: "h-3.5 w-3.5" }), "Sample data for demonstration"] })] })] })] }));
}
export function roleLabel(r) {
    return r === 'manager' ? 'Manager' : 'Employee';
}
