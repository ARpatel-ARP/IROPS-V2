import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { initialData } from '@/data/sampleData';
const STORAGE_KEY = 'irops-data-v1';
const ROLE_KEY = 'irops-role';
const ACTIVE_EMP_KEY = 'irops-active-emp';
const AppContext = createContext(null);
function loadData() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw)
            return JSON.parse(raw);
    }
    catch { /* ignore */ }
    return initialData;
}
export function AppProvider({ children }) {
    const [data, setData] = useState(loadData);
    const [role, setRoleState] = useState(() => {
        return localStorage.getItem(ROLE_KEY) || 'employee';
    });
    const [activeEmployeeId, setActiveEmployeeIdState] = useState(() => {
        return localStorage.getItem(ACTIVE_EMP_KEY) || 'emp-1';
    });
    const [toasts, setToasts] = useState([]);
    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }, [data]);
    useEffect(() => {
        localStorage.setItem(ROLE_KEY, role);
    }, [role]);
    useEffect(() => {
        localStorage.setItem(ACTIVE_EMP_KEY, activeEmployeeId);
    }, [activeEmployeeId]);
    const showToast = useCallback((message, type = 'success') => {
        const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        setToasts((prev) => [...prev, { id, message, type }]);
        setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500);
    }, []);
    const dismissToast = useCallback((id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);
    const setRole = useCallback((r) => setRoleState(r), []);
    const setActiveEmployeeId = useCallback((id) => setActiveEmployeeIdState(id), []);
    const addSkill = useCallback((empId, skill) => {
        setData((prev) => ({
            ...prev,
            employees: prev.employees.map((emp) => emp.id === empId
                ? { ...emp, skills: [...emp.skills, { ...skill, id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` }] }
                : emp),
        }));
    }, []);
    const updateSkill = useCallback((empId, skillId, skill) => {
        setData((prev) => ({
            ...prev,
            employees: prev.employees.map((emp) => emp.id === empId
                ? { ...emp, skills: emp.skills.map((s) => (s.id === skillId ? { ...skill, id: skillId } : s)) }
                : emp),
        }));
    }, []);
    const deleteSkill = useCallback((empId, skillId) => {
        setData((prev) => ({
            ...prev,
            employees: prev.employees.map((emp) => emp.id === empId
                ? { ...emp, skills: emp.skills.filter((s) => s.id !== skillId) }
                : emp),
        }));
    }, []);
    const addTask = useCallback((task) => {
        setData((prev) => ({
            ...prev,
            tasks: [
                ...prev.tasks,
                { ...task, id: `task-${Date.now()}`, createdAt: new Date().toISOString() },
            ],
        }));
    }, []);
    const updateTaskStatus = useCallback((taskId, status) => {
        setData((prev) => ({
            ...prev,
            tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)),
        }));
    }, []);
    const expressInterest = useCallback((taskId, employeeId) => {
        setData((prev) => {
            const exists = prev.interests.some((i) => i.taskId === taskId && i.employeeId === employeeId);
            if (exists)
                return prev;
            return {
                ...prev,
                interests: [
                    ...prev.interests,
                    {
                        id: `int-${Date.now()}`,
                        taskId,
                        employeeId,
                        status: 'Interested',
                        createdAt: new Date().toISOString(),
                    },
                ],
            };
        });
    }, []);
    const withdrawInterest = useCallback((taskId, employeeId) => {
        setData((prev) => ({
            ...prev,
            interests: prev.interests.filter((i) => !(i.taskId === taskId && i.employeeId === employeeId)),
        }));
    }, []);
    const setInterestStatus = useCallback((interestId, status) => {
        setData((prev) => ({
            ...prev,
            interests: prev.interests.map((i) => (i.id === interestId ? { ...i, status } : i)),
        }));
    }, []);
    const resetData = useCallback(() => {
        setData(initialData);
        showToast('Sample data has been reset', 'info');
    }, [showToast]);
    const activeEmployee = data.employees.find((e) => e.id === activeEmployeeId) || data.employees[0];
    const value = {
        data,
        role,
        activeEmployeeId,
        activeEmployee,
        toasts,
        setRole,
        setActiveEmployeeId,
        addSkill,
        updateSkill,
        deleteSkill,
        addTask,
        updateTaskStatus,
        expressInterest,
        withdrawInterest,
        setInterestStatus,
        showToast,
        dismissToast,
        resetData,
    };
    return _jsx(AppContext.Provider, { value: value, children: children });
}
export function useApp() {
    const ctx = useContext(AppContext);
    if (!ctx)
        throw new Error('useApp must be used within AppProvider');
    return ctx;
}
