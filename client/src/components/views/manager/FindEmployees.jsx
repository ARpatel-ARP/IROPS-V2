import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import { allSkillNames, proficiencyLevels } from '@/data/sampleData';
import { rankEmployees, proficiencyRank } from '@/utils/matching';
import { Select } from '@/components/shared/UI';
import { ProficiencyBadge, MatchBadge } from '@/components/shared/Badges';
import { Modal } from '@/components/shared/Modal';
import { Plus, X, Users, Info, CheckCircle2, XCircle } from 'lucide-react';
export function FindEmployees() {
    const { data } = useApp();
    const [selectedTaskId, setSelectedTaskId] = useState('');
    const [customSkills, setCustomSkills] = useState([]);
    const [newSkillName, setNewSkillName] = useState('');
    const [newSkillProf, setNewSkillProf] = useState('Intermediate');
    const [filter, setFilter] = useState('all'); // all | full | partial | none
    const [sortBy, setSortBy] = useState('match'); // match | name | proficiency
    const [detailMatch, setDetailMatch] = useState(null);
    const requirements = useMemo(() => {
        if (selectedTaskId) {
            const task = data.tasks.find((t) => t.id === selectedTaskId);
            return task?.requiredSkills || [];
        }
        return customSkills;
    }, [selectedTaskId, data.tasks, customSkills]);
    const matches = useMemo(() => {
        if (requirements.length === 0)
            return [];
        let result = rankEmployees(data.employees, requirements);
        if (filter === 'full')
            result = result.filter((m) => m.fullMatch);
        else if (filter === 'partial')
            result = result.filter((m) => !m.fullMatch && m.matchedCount > 0);
        else if (filter === 'none')
            result = result.filter((m) => m.matchedCount === 0);
        if (sortBy === 'name')
            result = [...result].sort((a, b) => a.employee.name.localeCompare(b.employee.name));
        else if (sortBy === 'proficiency') {
            result = [...result].sort((a, b) => {
                const aTotal = a.skillMatches.reduce((sum, sm) => sum + (sm.employeeProficiency ? proficiencyRank[sm.employeeProficiency] : 0), 0);
                const bTotal = b.skillMatches.reduce((sum, sm) => sum + (sm.employeeProficiency ? proficiencyRank[sm.employeeProficiency] : 0), 0);
                return bTotal - aTotal;
            });
        }
        return result;
    }, [data.employees, requirements, filter, sortBy]);
    function addCustomSkill() {
        if (!newSkillName.trim())
            return;
        const exists = customSkills.some((rs) => rs.skillName.toLowerCase() === newSkillName.trim().toLowerCase());
        if (exists)
            return;
        setCustomSkills([...customSkills, { skillName: newSkillName.trim(), minProficiency: newSkillProf }]);
        setNewSkillName('');
    }
    function removeCustomSkill(idx) {
        setCustomSkills(customSkills.filter((_, i) => i !== idx));
    }
    function handleTaskSelect(taskId) {
        setSelectedTaskId(taskId);
        setCustomSkills([]);
    }
    const fullCount = rankEmployees(data.employees, requirements).filter((m) => m.fullMatch).length;
    return (_jsxs("div", { className: "space-y-5", children: [_jsxs("div", { children: [_jsx("h3", { className: "text-lg font-semibold text-slate-800", children: "Find Qualified Employees" }), _jsx("p", { className: "text-sm text-gray-500 mt-0.5", children: "Select a task to see matching employees, or define custom skill requirements." })] }), _jsxs("div", { className: "rounded-xl border border-gray-200 bg-white p-5 space-y-4", children: [_jsxs("div", { className: "grid gap-4 sm:grid-cols-2", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-sm font-medium text-slate-700 mb-1.5", children: "Option 1: Select an Existing Task" }), _jsx(Select, { value: selectedTaskId, onChange: handleTaskSelect, placeholder: "\u2014 Select a task \u2014", options: data.tasks.map((t) => ({ value: t.id, label: t.title })) })] }), _jsx("div", { className: "flex items-end", children: _jsx("p", { className: "text-xs text-gray-400", children: "Or define custom requirements below. Selecting a task overrides custom skills." }) })] }), !selectedTaskId && (_jsxs("div", { children: [_jsx("label", { className: "block text-sm font-medium text-slate-700 mb-1.5", children: "Option 2: Define Required Skills" }), customSkills.length > 0 && (_jsx("div", { className: "space-y-2 mb-3", children: customSkills.map((rs, idx) => (_jsxs("div", { className: "flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 px-3 py-2", children: [_jsxs("span", { className: "text-sm font-medium text-slate-700", children: [rs.skillName, " ", _jsxs("span", { className: "text-xs text-gray-400", children: ["\u00B7 min ", rs.minProficiency] })] }), _jsx("button", { onClick: () => removeCustomSkill(idx), className: "rounded-md p-1 text-gray-400 hover:bg-gray-200 hover:text-rose-600", children: _jsx(X, { className: "h-4 w-4" }) })] }, idx))) })), _jsxs("div", { className: "flex flex-wrap items-end gap-2", children: [_jsx("input", { list: "skill-list-find", value: newSkillName, onChange: (e) => setNewSkillName(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter') {
                                            e.preventDefault();
                                            addCustomSkill();
                                        } }, placeholder: "Skill name", className: "flex-1 min-w-[160px] rounded-lg border border-gray-300 px-3 py-2 text-sm text-slate-700 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500" }), _jsx("datalist", { id: "skill-list-find", children: allSkillNames.map((n) => _jsx("option", { value: n }, n)) }), _jsx("div", { className: "w-36", children: _jsx(Select, { value: newSkillProf, onChange: (v) => setNewSkillProf(v), options: proficiencyLevels.map((p) => ({ value: p, label: p })) }) }), _jsxs("button", { onClick: addCustomSkill, className: "rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5", children: [_jsx(Plus, { className: "h-4 w-4" }), " Add"] })] })] }))] }), requirements.length === 0 ? (_jsxs("div", { className: "rounded-xl border border-gray-200 bg-white py-16 text-center", children: [_jsx("div", { className: "mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400", children: _jsx(Users, { className: "h-7 w-7" }) }), _jsx("h4", { className: "text-base font-semibold text-slate-700", children: "No requirements defined" }), _jsx("p", { className: "mt-1 text-sm text-gray-500", children: "Select a task or add custom skills to find matching employees." })] })) : (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [_jsxs("span", { className: "text-sm text-slate-600", children: [_jsx("strong", { className: "text-slate-800", children: matches.length }), " employee", matches.length !== 1 ? 's' : '', " found", fullCount > 0 && _jsxs("span", { className: "text-emerald-600 ml-1", children: ["\u00B7 ", fullCount, " full match", fullCount !== 1 ? 'es' : ''] })] }), _jsxs("div", { className: "ml-auto flex flex-wrap items-center gap-2", children: [_jsx("div", { className: "inline-flex rounded-lg border border-gray-200 bg-gray-50 p-1", children: [
                                            { v: 'all', l: 'All' },
                                            { v: 'full', l: 'Full Match' },
                                            { v: 'partial', l: 'Partial' },
                                            { v: 'none', l: 'No Match' },
                                        ].map((f) => (_jsx("button", { onClick: () => setFilter(f.v), className: `rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${filter === f.v ? 'bg-white text-slate-800 shadow-sm' : 'text-gray-500 hover:text-slate-700'}`, children: f.l }, f.v))) }), _jsx(Select, { value: sortBy, onChange: setSortBy, options: [
                                            { value: 'match', label: 'Sort: Best Match' },
                                            { value: 'name', label: 'Sort: Name' },
                                            { value: 'proficiency', label: 'Sort: Proficiency' },
                                        ], className: "w-44" })] })] }), _jsx("div", { className: "overflow-x-auto rounded-xl border border-gray-200 bg-white", children: _jsxs("table", { className: "w-full text-sm min-w-[700px]", children: [_jsx("thead", { className: "bg-gray-50 border-b border-gray-200", children: _jsxs("tr", { children: [_jsx("th", { className: "px-4 py-3 text-left font-semibold text-slate-600", children: "Employee" }), _jsx("th", { className: "px-4 py-3 text-left font-semibold text-slate-600", children: "Team" }), _jsx("th", { className: "px-4 py-3 text-left font-semibold text-slate-600", children: "Matching Skills" }), _jsx("th", { className: "px-4 py-3 text-left font-semibold text-slate-600", children: "Match Status" }), _jsx("th", { className: "px-4 py-3 text-right font-semibold text-slate-600", children: "Details" })] }) }), _jsx("tbody", { className: "divide-y divide-gray-100", children: matches.length === 0 ? (_jsx("tr", { children: _jsx("td", { colSpan: 5, className: "px-4 py-12 text-center text-gray-500", children: "No employees match the current filter." }) })) : (matches.map((m) => (_jsxs("tr", { className: "hover:bg-gray-50/50", children: [_jsx("td", { className: "px-4 py-3", children: _jsxs("div", { children: [_jsx("p", { className: "font-medium text-slate-800", children: m.employee.name }), _jsx("p", { className: "text-xs text-gray-400", children: m.employee.role })] }) }), _jsx("td", { className: "px-4 py-3 text-slate-600", children: m.employee.team }), _jsx("td", { className: "px-4 py-3", children: _jsx("div", { className: "flex flex-wrap gap-1", children: m.skillMatches.map((sm) => (_jsxs("span", { className: `inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-xs font-medium ${sm.met ? 'bg-emerald-50 text-emerald-700' : sm.hasSkill ? 'bg-amber-50 text-amber-700' : 'bg-gray-100 text-gray-500'}`, children: [sm.met ? _jsx(CheckCircle2, { className: "h-3 w-3" }) : sm.hasSkill ? _jsx(Info, { className: "h-3 w-3" }) : _jsx(XCircle, { className: "h-3 w-3" }), sm.skillName] }, sm.skillName))) }) }), _jsx("td", { className: "px-4 py-3", children: _jsx(MatchBadge, { full: m.fullMatch, matched: m.matchedCount, total: m.totalRequired }) }), _jsx("td", { className: "px-4 py-3 text-right", children: _jsx("button", { onClick: () => setDetailMatch(m), className: "rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-gray-50 transition-colors", children: "View" }) })] }, m.employee.id)))) })] }) }), _jsx("p", { className: "text-xs text-gray-400", children: "Matching is based on self-reported skills compared against minimum proficiency requirements. A match does not guarantee actual competence." })] })), _jsx(Modal, { open: !!detailMatch, onClose: () => setDetailMatch(null), title: "Employee Match Details", size: "lg", children: detailMatch && _jsx(EmployeeMatchDetail, { match: detailMatch }) })] }));
}
function EmployeeMatchDetail({ match }) {
    const emp = match.employee;
    return (_jsxs("div", { className: "space-y-5", children: [_jsxs("div", { children: [_jsx("h4", { className: "text-lg font-semibold text-slate-800", children: emp.name }), _jsxs("p", { className: "text-sm text-gray-500", children: [emp.role, " \u00B7 ", emp.team] })] }), _jsx("div", { className: `rounded-lg px-4 py-3 ${match.fullMatch ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`, children: _jsx("p", { className: "text-sm font-medium", children: match.reason }) }), _jsxs("div", { children: [_jsx("p", { className: "text-sm font-semibold text-slate-700 mb-2", children: "Skill-by-Skill Comparison" }), _jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { className: "bg-gray-50", children: _jsxs("tr", { children: [_jsx("th", { className: "px-3 py-2 text-left font-medium text-gray-600", children: "Required Skill" }), _jsx("th", { className: "px-3 py-2 text-left font-medium text-gray-600", children: "Min. Required" }), _jsx("th", { className: "px-3 py-2 text-left font-medium text-gray-600", children: "Employee Level" }), _jsx("th", { className: "px-3 py-2 text-left font-medium text-gray-600", children: "Years" }), _jsx("th", { className: "px-3 py-2 text-left font-medium text-gray-600", children: "Status" })] }) }), _jsx("tbody", { className: "divide-y divide-gray-100", children: match.skillMatches.map((sm) => {
                                    const empSkill = emp.skills.find((s) => s.name.toLowerCase() === sm.skillName.toLowerCase());
                                    return (_jsxs("tr", { children: [_jsx("td", { className: "px-3 py-2 font-medium text-slate-700", children: sm.skillName }), _jsx("td", { className: "px-3 py-2", children: _jsx(ProficiencyBadge, { level: sm.required }) }), _jsx("td", { className: "px-3 py-2", children: sm.employeeProficiency ? _jsx(ProficiencyBadge, { level: sm.employeeProficiency }) : _jsx("span", { className: "text-xs text-gray-400", children: "Not listed" }) }), _jsx("td", { className: "px-3 py-2 text-slate-600", children: empSkill?.years ?? '—' }), _jsx("td", { className: "px-3 py-2", children: sm.met ? _jsxs("span", { className: "inline-flex items-center gap-1 text-xs text-emerald-600 font-medium", children: [_jsx(CheckCircle2, { className: "h-3.5 w-3.5" }), " Met"] }) : _jsxs("span", { className: "inline-flex items-center gap-1 text-xs text-rose-500 font-medium", children: [_jsx(XCircle, { className: "h-3.5 w-3.5" }), " Not met"] }) })] }, sm.skillName));
                                }) })] })] }), _jsxs("div", { children: [_jsx("p", { className: "text-sm font-semibold text-slate-700 mb-2", children: "All Employee Skills" }), _jsx("div", { className: "flex flex-wrap gap-2", children: emp.skills.map((s) => (_jsxs("div", { className: "rounded-lg border border-gray-200 px-3 py-1.5", children: [_jsx("span", { className: "text-sm font-medium text-slate-700", children: s.name }), _jsx("span", { className: "ml-2", children: _jsx(ProficiencyBadge, { level: s.proficiency }) }), _jsxs("span", { className: "ml-2 text-xs text-gray-400", children: [s.years, " yr", s.years !== 1 ? 's' : ''] })] }, s.id))) })] })] }));
}
