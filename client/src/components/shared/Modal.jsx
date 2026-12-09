import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { X } from 'lucide-react';
export function Modal({ open, onClose, title, children, size = 'md' }) {
    if (!open)
        return null;
    const widthClass = size === 'sm' ? 'max-w-md' : size === 'lg' ? 'max-w-3xl' : 'max-w-lg';
    return (_jsxs("div", { className: "fixed inset-0 z-50 flex items-center justify-center p-4", children: [_jsx("div", { className: "absolute inset-0 bg-slate-900/40", onClick: onClose }), _jsxs("div", { className: `relative w-full ${widthClass} max-h-[90vh] overflow-y-auto rounded-xl bg-white shadow-2xl`, children: [_jsxs("div", { className: "flex items-center justify-between border-b border-gray-200 px-6 py-4", children: [_jsx("h3", { className: "text-lg font-semibold text-slate-800", children: title }), _jsx("button", { onClick: onClose, className: "text-gray-400 hover:text-gray-600 transition-colors", children: _jsx(X, { className: "h-5 w-5" }) })] }), _jsx("div", { className: "px-6 py-5", children: children })] })] }));
}
