import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { allSkillNames, proficiencyLevels } from '@/data/sampleData';
import { Modal } from '@/components/shared/Modal';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ProficiencyBadge } from '@/components/shared/Badges';
import { Select } from '@/components/shared/UI';
import { Plus, Pencil, Trash2, Award, Info } from 'lucide-react';
const emptyForm = { name: '', proficiency: 'Beginner', years: 1, description: '' };
export function MySkills() {
    const { activeEmployee, addSkill, updateSkill, deleteSkill, showToast } = useApp();
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [errors, setErrors] = useState({});
    const [deleteTarget, setDeleteTarget] = useState(null);
    const skills = activeEmployee.skills;
    function openAdd() {
        setEditingId(null);
        setForm(emptyForm);
        setErrors({});
        setModalOpen(true);
    }
    function openEdit(skill) {
        setEditingId(skill.id);
        setForm({ name: skill.name, proficiency: skill.proficiency, years: skill.years, description: skill.description || '' });
        setErrors({});
        setModalOpen(true);
    }
    function validate() {
        const e = {};
        if (!form.name.trim())
            e.name = 'Skill name is required';
        if (form.years < 0)
            e.years = 'Years cannot be negative';
        if (form.years > 50)
            e.years = 'Please enter a realistic value';
        // duplicate check
        const dup = skills.find((s) => s.name.toLowerCase() === form.name.trim().toLowerCase() && s.id !== editingId);
        if (dup)
            e.name = 'You already have this skill';
        setErrors(e);
        return Object.keys(e).length === 0;
    }
    function handleSave() {
        if (!validate())
            return;
        const payload = {
            name: form.name.trim(),
            proficiency: form.proficiency,
            years: form.years,
            description: form.description.trim() || undefined,
        };
        if (editingId) {
            updateSkill(activeEmployee.id, editingId, payload);
            showToast('Skill updated successfully');
        }
        else {
            addSkill(activeEmployee.id, payload);
            showToast('Skill added successfully');
        }
        setModalOpen(false);
    }
    function handleDelete() {
        if (!deleteTarget)
            return;
        deleteSkill(activeEmployee.id, deleteTarget.id);
        showToast('Skill deleted', 'info');
        setDeleteTarget(null);
    }
    return (_jsxs("div", { className: "space-y-5", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("h3", { className: "text-lg font-semibold text-slate-800", children: "My Skills" }), _jsxs("p", { className: "text-sm text-gray-500 mt-0.5", children: ["Self-reported skills for ", activeEmployee.name] })] }), _jsxs("button", { onClick: openAdd, className: "inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 transition-colors", children: [_jsx(Plus, { className: "h-4 w-4" }), " Add Skill"] })] }), _jsxs("div", { className: "rounded-lg border border-amber-100 bg-amber-50/50 px-4 py-2.5 flex items-center gap-2", children: [_jsx(Info, { className: "h-4 w-4 text-amber-600 flex-shrink-0" }), _jsx("p", { className: "text-sm text-amber-800", children: "These are self-reported skills. They are not company-verified." })] }), skills.length === 0 ? (_jsxs("div", { className: "rounded-xl border border-gray-200 bg-white py-16 text-center", children: [_jsx("div", { className: "mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400", children: _jsx(Award, { className: "h-7 w-7" }) }), _jsx("h4", { className: "text-base font-semibold text-slate-700", children: "No skills yet" }), _jsx("p", { className: "mt-1 text-sm text-gray-500", children: "Add your technical skills to get matched with tasks." }), _jsxs("button", { onClick: openAdd, className: "mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700", children: [_jsx(Plus, { className: "h-4 w-4" }), " Add Your First Skill"] })] })) : (_jsx("div", { className: "overflow-hidden rounded-xl border border-gray-200 bg-white", children: _jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { className: "bg-gray-50 border-b border-gray-200", children: _jsxs("tr", { children: [_jsx("th", { className: "px-4 py-3 text-left font-semibold text-slate-600", children: "Skill" }), _jsx("th", { className: "px-4 py-3 text-left font-semibold text-slate-600", children: "Proficiency" }), _jsx("th", { className: "px-4 py-3 text-left font-semibold text-slate-600", children: "Years" }), _jsx("th", { className: "px-4 py-3 text-left font-semibold text-slate-600 hidden md:table-cell", children: "Description" }), _jsx("th", { className: "px-4 py-3 text-right font-semibold text-slate-600", children: "Actions" })] }) }), _jsx("tbody", { className: "divide-y divide-gray-100", children: skills.map((s) => (_jsxs("tr", { className: "hover:bg-gray-50/50", children: [_jsx("td", { className: "px-4 py-3 font-medium text-slate-800", children: s.name }), _jsx("td", { className: "px-4 py-3", children: _jsx(ProficiencyBadge, { level: s.proficiency }) }), _jsxs("td", { className: "px-4 py-3 text-slate-600", children: [s.years, " year", s.years !== 1 ? 's' : ''] }), _jsx("td", { className: "px-4 py-3 text-gray-500 max-w-xs hidden md:table-cell", children: s.description || '—' }), _jsx("td", { className: "px-4 py-3", children: _jsxs("div", { className: "flex items-center justify-end gap-1", children: [_jsx("button", { onClick: () => openEdit(s), className: "rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-slate-700 transition-colors", title: "Edit", children: _jsx(Pencil, { className: "h-4 w-4" }) }), _jsx("button", { onClick: () => setDeleteTarget(s), className: "rounded-md p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-600 transition-colors", title: "Delete", children: _jsx(Trash2, { className: "h-4 w-4" }) })] }) })] }, s.id))) })] }) })), _jsx(Modal, { open: modalOpen, onClose: () => setModalOpen(false), title: editingId ? 'Edit Skill' : 'Add Skill', children: _jsxs("div", { className: "space-y-4", children: [_jsxs(Field, { label: "Skill Name", error: errors.name, children: [_jsx("input", { list: "skill-list", value: form.name, onChange: (e) => setForm({ ...form, name: e.target.value }), placeholder: "e.g. C#, PLC Programming, Networking", className: "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-slate-700 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500" }), _jsx("datalist", { id: "skill-list", children: allSkillNames.map((n) => _jsx("option", { value: n }, n)) })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsx(Field, { label: "Proficiency", children: _jsx(Select, { value: form.proficiency, onChange: (v) => setForm({ ...form, proficiency: v }), options: proficiencyLevels.map((p) => ({ value: p, label: p })) }) }), _jsx(Field, { label: "Years of Experience", error: errors.years, children: _jsx("input", { type: "number", min: 0, max: 50, value: form.years, onChange: (e) => setForm({ ...form, years: parseInt(e.target.value) || 0 }), className: "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-slate-700 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500" }) })] }), _jsx(Field, { label: "Description (optional)", children: _jsx("textarea", { value: form.description, onChange: (e) => setForm({ ...form, description: e.target.value }), rows: 2, placeholder: "Brief context about your experience", className: "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-slate-700 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500 resize-none" }) }), _jsxs("div", { className: "flex justify-end gap-3 pt-2", children: [_jsx("button", { onClick: () => setModalOpen(false), className: "rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-gray-50", children: "Cancel" }), _jsx("button", { onClick: handleSave, className: "rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700", children: editingId ? 'Save Changes' : 'Add Skill' })] })] }) }), _jsx(ConfirmDialog, { open: !!deleteTarget, title: "Delete Skill", message: `Are you sure you want to delete "${deleteTarget?.name}"? This cannot be undone.`, confirmLabel: "Delete", onConfirm: handleDelete, onCancel: () => setDeleteTarget(null) })] }));
}
function Field({ label, error, children }) {
    return (_jsxs("div", { children: [_jsx("label", { className: "block text-sm font-medium text-slate-700 mb-1.5", children: label }), children, error && _jsx("p", { className: "mt-1 text-xs text-rose-600", children: error })] }));
}
