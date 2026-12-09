import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useRef, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { Menu, UserCog, User as UserIcon, ChevronDown, Shield } from 'lucide-react';
export function Topbar({ title, onOpenSidebar }) {
    const { role, setRole, activeEmployee, data, setActiveEmployeeId } = useApp();
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef(null);
    useEffect(() => {
        function handler(e) {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setMenuOpen(false);
            }
        }
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);
    const initials = activeEmployee.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    return (_jsxs("header", { className: "flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 lg:px-6", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx("button", { onClick: onOpenSidebar, className: "rounded-lg p-2 text-gray-500 hover:bg-gray-100 lg:hidden", children: _jsx(Menu, { className: "h-5 w-5" }) }), _jsx("h2", { className: "text-base font-semibold text-slate-800", children: title })] }), _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "inline-flex rounded-lg border border-gray-200 bg-gray-50 p-1", children: ['employee', 'manager'].map((r) => {
                            const Icon = r === 'manager' ? UserCog : UserIcon;
                            return (_jsxs("button", { onClick: () => setRole(r), className: `flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${role === r ? 'bg-white text-slate-800 shadow-sm' : 'text-gray-500 hover:text-slate-700'}`, children: [_jsx(Icon, { className: "h-3.5 w-3.5" }), _jsx("span", { className: "hidden sm:inline", children: r === 'manager' ? 'Manager' : 'Employee' })] }, r));
                        }) }), role === 'employee' && (_jsx("select", { value: activeEmployee.id, onChange: (e) => setActiveEmployeeId(e.target.value), className: "hidden sm:block rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-slate-500 focus:outline-none", children: data.employees.map((emp) => (_jsx("option", { value: emp.id, children: emp.name }, emp.id))) })), _jsxs("div", { className: "relative", ref: menuRef, children: [_jsxs("button", { onClick: () => setMenuOpen((o) => !o), className: "flex items-center gap-2 rounded-lg border border-gray-200 py-1 pl-1 pr-2 hover:bg-gray-50 transition-colors", children: [_jsx("div", { className: "flex h-8 w-8 items-center justify-center rounded-full bg-slate-700 text-xs font-semibold text-white", children: initials }), _jsx(ChevronDown, { className: "h-4 w-4 text-gray-400" })] }), menuOpen && (_jsxs("div", { className: "absolute right-0 top-full mt-2 w-64 rounded-lg border border-gray-200 bg-white shadow-lg z-50", children: [_jsxs("div", { className: "border-b border-gray-100 px-4 py-3", children: [_jsx("p", { className: "text-sm font-semibold text-slate-800", children: activeEmployee.name }), _jsx("p", { className: "text-xs text-gray-500", children: activeEmployee.role }), _jsx("p", { className: "text-xs text-gray-500", children: activeEmployee.team })] }), _jsxs("div", { className: "px-4 py-3", children: [_jsx("p", { className: "text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-2", children: "Viewing as" }), _jsxs("div", { className: "flex items-center gap-2 text-sm text-slate-700", children: [_jsx(Shield, { className: "h-4 w-4 text-slate-500" }), role === 'manager' ? 'Manager (Demo)' : 'Employee (Demo)'] }), _jsx("p", { className: "mt-2 text-[11px] text-gray-400", children: "Role switching is for demonstration only. No real login." })] }), role === 'employee' && (_jsxs("div", { className: "border-t border-gray-100 px-4 py-3 sm:hidden", children: [_jsx("label", { className: "block text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-1.5", children: "Active Employee" }), _jsx("select", { value: activeEmployee.id, onChange: (e) => setActiveEmployeeId(e.target.value), className: "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-slate-700", children: data.employees.map((emp) => (_jsx("option", { value: emp.id, children: emp.name }, emp.id))) })] }))] }))] })] })] }));
}
