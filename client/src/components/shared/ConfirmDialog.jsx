import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Modal } from './Modal';
export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', onConfirm, onCancel, }) {
    return (_jsxs(Modal, { open: open, onClose: onCancel, title: title, size: "sm", children: [_jsx("p", { className: "text-sm text-slate-600 mb-6", children: message }), _jsxs("div", { className: "flex justify-end gap-3", children: [_jsx("button", { onClick: onCancel, className: "rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-gray-50 transition-colors", children: "Cancel" }), _jsx("button", { onClick: onConfirm, className: "rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 transition-colors", children: confirmLabel })] })] }));
}
