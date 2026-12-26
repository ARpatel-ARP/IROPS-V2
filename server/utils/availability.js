import Interest from "../models/Interest.js";
import Task from "../models/Task.js";

const overlaps = (aStart, aEnd, bStart, bEnd) => {
  const aS = aStart ? new Date(aStart) : new Date("1970-01-01");
  const aE = aEnd ? new Date(aEnd) : new Date("2999-12-31");
  const bS = bStart ? new Date(bStart) : new Date("1970-01-01");
  const bE = bEnd ? new Date(bEnd) : new Date("2999-12-31");
  return aS <= bE && bS <= aE;
};

export const getEmployeeAvailability = async (employeeId, proposedTask) => {
  const assignments = await Interest.find({ employee: employeeId, status: "SELECTED", task: { $ne: proposedTask?._id } }).select("task");
  const taskIds = assignments.map((item) => item.task);
  const activeTasks = await Task.find({ _id: { $in: taskIds }, status: { $in: ["OPEN", "IN_PROGRESS"] } }).select("title startDate deadline allocationHoursPerDay");
  const overlapping = activeTasks.filter((task) => overlaps(task.startDate, task.deadline, proposedTask?.startDate, proposedTask?.deadline));
  const assignedHours = overlapping.reduce((sum, task) => sum + Number(task.allocationHoursPerDay || 4), 0);
  const requestedHours = Number(proposedTask?.allocationHoursPerDay || 4);
  return {
    capacityHours: 8,
    assignedHours,
    requestedHours,
    remainingHours: Math.max(0, 8 - assignedHours),
    availabilityPercentage: Math.round((Math.max(0, 8 - assignedHours) / 8) * 100),
    conflict: assignedHours + requestedHours > 8,
    overlappingTasks: overlapping.map((task) => ({ id: task._id, title: task.title, hoursPerDay: task.allocationHoursPerDay || 4 })),
  };
};
