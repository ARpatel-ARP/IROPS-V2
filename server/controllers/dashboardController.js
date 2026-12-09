import Task from "../models/Task.js";
import Interest from "../models/Interest.js";
import TemporaryTeam from "../models/TemporaryTeam.js";
import AuditLog from "../models/AuditLog.js";
export const getDashboard = async (req, res) => {
  const user = req.employee;
  const isAdmin = user.roles.includes("ADMIN");
  const tasks = await Task.find(isAdmin ? {} : { createdBy: user._id }).select(
    "_id status",
  );
  const taskIds = tasks.map((t) => t._id);
  const pendingHome = isAdmin
    ? await Interest.countDocuments({ status: "PENDING_MANAGER_APPROVAL" })
    : user.roles.includes("TEAM_MANAGER")
      ? await Interest.countDocuments({
          teamManager: user._id,
          status: "PENDING_MANAGER_APPROVAL",
        })
      : 0;
  const pendingTask =
    user.roles.includes("TASK_MANAGER") || isAdmin
      ? await Interest.countDocuments({
          task: { $in: taskIds },
          status: "PENDING_TASK_MANAGER_DECISION",
        })
      : 0;
  const myRequests = await Interest.countDocuments({ employee: user._id });
  const teams = await TemporaryTeam.countDocuments({
    task: { $in: taskIds },
    status: "ACTIVE",
  });
  const recent = await AuditLog.find(
    isAdmin ? {} : { entityType: "Task", entityId: { $in: taskIds } },
  )
    .populate("actor", "name employeeId")
    .sort({ createdAt: -1 })
    .limit(10);
  res.json({
    success: true,
    data: {
      openTasks: tasks.filter((t) => t.status === "OPEN").length,
      pendingHomeManagerReviews: pendingHome,
      pendingTaskManagerDecisions: pendingTask,
      myRequests,
      activeTemporaryTeams: teams,
      recentActivity: recent,
    },
  });
};
