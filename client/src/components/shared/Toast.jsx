import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useApp } from '@/context/AppContext';
import { CheckCircle2, XCircle, Info, X } from 'lucide-react';
export function ToastContainer() {
    const { toasts, dismissToast } = useApp();
    if (toasts.length === 0)
        return null;
    return (_jsx("div", { className: "fixed bottom-6 right-6 z-50 flex flex-col gap-2", children: toasts.map((t) => {
            const Icon = t.type === 'success' ? CheckCircle2 : t.type === 'error' ? XCircle : Info;
            const color = t.type === 'success' ? 'text-emerald-600' : t.type === 'error' ? 'text-rose-600' : 'text-blue-600';
            return (_jsxs("div", { className: "flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-lg min-w-[280px] max-w-md animate-slide-in", children: [_jsx(Icon, { className: `h-5 w-5 flex-shrink-0 ${color}` }), _jsx("span", { className: "text-sm text-slate-700 flex-1", children: t.message }), _jsx("button", { onClick: () => dismissToast(t.id), className: "text-gray-400 hover:text-gray-600", children: _jsx(X, { className: "h-4 w-4" }) })] }, t.id));
        }) }));
}
