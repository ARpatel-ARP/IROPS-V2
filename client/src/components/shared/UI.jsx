import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
export function Select({ value, onChange, options, placeholder, className = '' }) {
    return (_jsxs("div", { className: `relative ${className}`, children: [_jsxs("select", { value: value, onChange: (e) => onChange(e.target.value), className: "w-full appearance-none rounded-lg border border-gray-300 bg-white px-3 py-2 pr-9 text-sm text-slate-700 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500 transition-colors", children: [placeholder && _jsx("option", { value: "", children: placeholder }), options.map((o) => (_jsx("option", { value: o.value, children: o.label }, o.value)))] }), _jsx(ChevronDown, { className: "pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" })] }));
}
export function FilterTabs({ value, onChange, options }) {
    return (_jsx("div", { className: "inline-flex rounded-lg border border-gray-200 bg-gray-50 p-1", children: options.map((o) => (_jsx("button", { onClick: () => onChange(o.value), className: `rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${value === o.value ? 'bg-white text-slate-800 shadow-sm' : 'text-gray-500 hover:text-slate-700'}`, children: o.label }, o.value))) }));
}
export function EmptyState({ icon, title, description, action }) {
    return (_jsxs("div", { className: "flex flex-col items-center justify-center py-16 text-center", children: [_jsx("div", { className: "mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400", children: icon }), _jsx("h3", { className: "text-base font-semibold text-slate-700", children: title }), description && _jsx("p", { className: "mt-1 text-sm text-gray-500 max-w-sm", children: description }), action && _jsx("div", { className: "mt-4", children: action })] }));
}
export function SearchInput({ value, onChange, placeholder = 'Search...' }) {
    const [focused, setFocused] = useState(false);
    return (_jsxs("div", { className: "relative", children: [_jsx("input", { type: "text", value: value, onChange: (e) => onChange(e.target.value), onFocus: () => setFocused(true), onBlur: () => setFocused(false), placeholder: placeholder, className: "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-slate-700 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500 transition-colors" }), focused && _jsx("span", { className: "sr-only", children: "focused" })] }));
}
