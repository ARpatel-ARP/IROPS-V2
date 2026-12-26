import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import matchingRoutes from "./routes/matchingRoutes.js";
import skillRoutes from "./routes/skillRoutes.js";
import employeeRoutes from "./routes/employeeRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import interestRoutes from "./routes/interestRoutes.js";
import teamRoutes from "./routes/teamRoutes.js";
import organizationalTeamRoutes from "./routes/organizationalTeamRoutes.js";
import auditRoutes from "./routes/auditRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import skillRequestRoutes from "./routes/skillRequestRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import { protect } from "./middleware/authmiddleware.js";
const app = express();
app.use(
  cors({
    origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(",") : true,
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.get("/", (req, res) =>
  res.json({ success: true, message: "IROPS API is running." }),
);
app.get("/api/health", (req, res) =>
  res.json({
    success: true,
    server: "Running",
    timestamp: new Date().toISOString(),
  }),
);
app.get("/api/health/db", (req, res) => {
  const ok = mongoose.connection.readyState === 1;
  res
    .status(ok ? 200 : 503)
    .json({ success: ok, database: ok ? "Connected" : "Disconnected" });
});
app.use("/api/auth", authRoutes);
app.use("/api/skills", skillRoutes);
app.use("/api/skill-requests", skillRequestRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/matching", matchingRoutes);
app.use("/api/interests", interestRoutes);
app.use("/api/teams", teamRoutes);
app.use("/api/organizational-teams", organizationalTeamRoutes);
app.use("/api/audit", auditRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use((req, res) =>
  res.status(404).json({ success: false, message: "API route not found." }),
);
app.use((err, req, res, next) => {
  console.error(err);
  res
    .status(err.status || 500)
    .json({ success: false, message: err.message || "Internal server error." });
});
export default app;
