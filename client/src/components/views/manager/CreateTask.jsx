import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { allSkillNames, proficiencyLevels } from '@/data/sampleData';
import { Select } from '@/components/shared/UI';
import { Plus, X, Briefcase, Check } from 'lucide-react';
const teams = ['Software Engineering', 'IT Support', 'Industrial Automation', 'Operations', 'Quality Assurance'];
export function CreateTask() {
    const { addTask, showToast } = useApp();
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [team, setTeam] = useState('');
    const [estimatedDuration, setEstimatedDuration] = useState('');
    const [deadline, setDeadline] = useState('');
    const [requiredSkills, setRequiredSkills] = useState([]);
    const [newSkillName, setNewSkillName] = useState('');
    const [newSkillProf, setNewSkillProf] = useState('Intermediate');
    const [errors, setErrors] = useState({});
    const [success, setSuccess] = useState(false);
    function addRequiredSkill() {
        if (!newSkillName.trim())
            return;
        const exists = requiredSkills.some((rs) => rs.skillName.toLowerCase() === newSkillName.trim().toLowerCase());
        if (exists) {
            showToast('That skill is already in the list', 'error');
            return;
        }
        setRequiredSkills([...requiredSkills, { skillName: newSkillName.trim(), minProficiency: newSkillProf }]);
        setNewSkillName('');
    }
    function removeRequiredSkill(idx) {
        setRequiredSkills(requiredSkills.filter((_, i) => i !== idx));
    }
    function validate() {
        const e = {};
        if (!title.trim())
            e.title = 'Task title is required';
        if (!description.trim())
            e.description = 'Description is required';
        if (!team)
            e.team = 'Team is required';
        if (!estimatedDuration.trim())
            e.estimatedDuration = 'Estimated duration is required';
        if (requiredSkills.length === 0)
            e.requiredSkills = 'At least one required skill is needed';
        setErrors(e);
        return Object.keys(e).length === 0;
    }
    function handleSubmit(e) {
        e.preventDefault();
        if (!validate())
            return;
        addTask({
            title: title.trim(),
            description: description.trim(),
            team,
            requiredSkills,
            estimatedDuration: estimatedDuration.trim(),
            status: 'Open',
            deadline: deadline || undefined,
        });
        showToast('Task created successfully! It is now on the Task Board.');
        setSuccess(true);
        // Reset form
        setTitle('');
        setDescription('');
        setTeam('');
        setEstimatedDuration('');
        setDeadline('');
        setRequiredSkills([]);
        setErrors({});
        setTimeout(() => setSuccess(false), 3000);
    }
    return (_jsxs("div", { className: "max-w-2xl space-y-5", children: [_jsxs("div", { children: [_jsx("h3", { className: "text-lg font-semibold text-slate-800", children: "Create a New Task" }), _jsx("p", { className: "text-sm text-gray-500 mt-0.5", children: "Define the task requirements so employees can discover it and express interest." })] }), success && (_jsxs("div", { className: "rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 flex items-center gap-2", children: [_jsx(Check, { className: "h-5 w-5 text-emerald-600" }), _jsx("p", { className: "text-sm text-emerald-700", children: "Task created successfully! It is now visible on the Task Board and in Find Employees." })] })), _jsxs("form", { onSubmit: handleSubmit, className: "space-y-5 rounded-xl border border-gray-200 bg-white p-6", children: [_jsx(Field, { label: "Task Title", error: errors.title, children: _jsx("input", { value: title, onChange: (e) => setTitle(e.target.value), placeholder: "e.g. Develop Sensor Data Dashboard", className: "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-slate-700 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500" }) }), _jsx(Field, { label: "Description", error: errors.description, children: _jsx("textarea", { value: description, onChange: (e) => setDescription(e.target.value), rows: 3, placeholder: "Describe what the task involves and what the expected outcome is.", className: "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-slate-700 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500 resize-none" }) }), _jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-4", children: [_jsx(Field, { label: "Team / Department", error: errors.team, children: _jsx(Select, { value: team, onChange: setTeam, placeholder: "Select team", options: teams.map((t) => ({ value: t, label: t })) }) }), _jsx(Field, { label: "Estimated Duration", error: errors.estimatedDuration, children: _jsx("input", { value: estimatedDuration, onChange: (e) => setEstimatedDuration(e.target.value), placeholder: "e.g. 4 weeks", className: "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-slate-700 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500" }) })] }), _jsx(Field, { label: "Deadline (optional)", children: _jsx("input", { type: "date", value: deadline, onChange: (e) => setDeadline(e.target.value), className: "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-slate-700 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500 sm:w-auto" }) }), _jsxs("div", { children: [_jsx("label", { className: "block text-sm font-medium text-slate-700 mb-1.5", children: "Required Skills" }), _jsx("p", { className: "text-xs text-gray-400 mb-3", children: "Add the skills needed for this task and set the minimum proficiency for each." }), requiredSkills.length > 0 && (_jsx("div", { className: "space-y-2 mb-3", children: requiredSkills.map((rs, idx) => (_jsxs("div", { className: "flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 px-3 py-2", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Briefcase, { className: "h-3.5 w-3.5 text-gray-400" }), _jsx("span", { className: "text-sm font-medium text-slate-700", children: rs.skillName }), _jsxs("span", { className: "text-xs text-gray-400", children: ["\u00B7 min ", rs.minProficiency] })] }), _jsx("button", { type: "button", onClick: () => removeRequiredSkill(idx), className: "rounded-md p-1 text-gray-400 hover:bg-gray-200 hover:text-rose-600 transition-colors", children: _jsx(X, { className: "h-4 w-4" }) })] }, idx))) })), _jsxs("div", { className: "flex flex-wrap items-end gap-2", children: [_jsxs("div", { className: "flex-1 min-w-[180px]", children: [_jsx("input", { list: "skill-list-create", value: newSkillName, onChange: (e) => setNewSkillName(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    addRequiredSkill();
                                                } }, placeholder: "Skill name", className: "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-slate-700 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500" }), _jsx("datalist", { id: "skill-list-create", children: allSkillNames.map((n) => _jsx("option", { value: n }, n)) })] }), _jsx("div", { className: "w-40", children: _jsx(Select, { value: newSkillProf, onChange: (v) => setNewSkillProf(v), options: proficiencyLevels.map((p) => ({ value: p, label: p })) }) }), _jsxs("button", { type: "button", onClick: addRequiredSkill, className: "rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5", children: [_jsx(Plus, { className: "h-4 w-4" }), " Add"] })] }), errors.requiredSkills && _jsx("p", { className: "mt-1.5 text-xs text-rose-600", children: errors.requiredSkills })] }), _jsx("div", { className: "flex justify-end pt-2 border-t border-gray-100", children: _jsx("button", { type: "submit", className: "rounded-lg bg-slate-800 px-6 py-2.5 text-sm font-medium text-white hover:bg-slate-700 transition-colors", children: "Create Task" }) })] })] }));
}
function Field({ label, error, children }) {
    return (_jsxs("div", { children: [_jsx("label", { className: "block text-sm font-medium text-slate-700 mb-1.5", children: label }), children, error && _jsx("p", { className: "mt-1 text-xs text-rose-600", children: error })] }));
}
