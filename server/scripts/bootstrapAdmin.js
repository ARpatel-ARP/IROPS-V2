import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Employee from "../models/Employee.js";
dotenv.config();

try {
  const {
    MONGO_URI,
    BOOTSTRAP_ADMIN_EMPLOYEE_ID,
    BOOTSTRAP_ADMIN_NAME,
    BOOTSTRAP_ADMIN_EMAIL,
    BOOTSTRAP_ADMIN_PASSWORD,
    BOOTSTRAP_ADMIN_DEPARTMENT,
    BOOTSTRAP_ADMIN_TEAM,
    BOOTSTRAP_ADMIN_JOB_TITLE,
  } = process.env;
  if (!MONGO_URI) throw new Error("MONGO_URI is required.");
  const required = [
    BOOTSTRAP_ADMIN_EMPLOYEE_ID,
    BOOTSTRAP_ADMIN_NAME,
    BOOTSTRAP_ADMIN_EMAIL,
    BOOTSTRAP_ADMIN_PASSWORD,
    BOOTSTRAP_ADMIN_DEPARTMENT,
    BOOTSTRAP_ADMIN_TEAM,
    BOOTSTRAP_ADMIN_JOB_TITLE,
  ];
  if (required.some((value) => !value))
    throw new Error(
      "Set all BOOTSTRAP_ADMIN_* variables in .env before running this script.",
    );
  if (BOOTSTRAP_ADMIN_PASSWORD.length < 12)
    throw new Error(
      "Bootstrap admin password must contain at least 12 characters.",
    );
  await mongoose.connect(MONGO_URI);
  if (await Employee.exists({ roles: "ADMIN" }))
    throw new Error(
      "An ADMIN account already exists. Bootstrap is disabled; use the admin dashboard/API for future administration.",
    );
  const email = BOOTSTRAP_ADMIN_EMAIL.trim().toLowerCase();
  if (
    await Employee.exists({
      $or: [{ email }, { employeeId: BOOTSTRAP_ADMIN_EMPLOYEE_ID.trim() }],
    })
  )
    throw new Error("That email or employee ID is already in use.");
  const employee = await Employee.create({
    employeeId: BOOTSTRAP_ADMIN_EMPLOYEE_ID.trim(),
    name: BOOTSTRAP_ADMIN_NAME.trim(),
    email,
    passwordHash: await bcrypt.hash(BOOTSTRAP_ADMIN_PASSWORD, 12),
    department: BOOTSTRAP_ADMIN_DEPARTMENT.trim(),
    team: BOOTSTRAP_ADMIN_TEAM.trim(),
    jobTitle: BOOTSTRAP_ADMIN_JOB_TITLE.trim(),
    roles: ["ADMIN"],
    pendingRoleRequests: [],
    isActive: true,
  });
  console.log(
    `Initial administrator created: ${employee.email} (${employee.employeeId}).`,
  );
} catch (error) {
  console.error("Admin bootstrap failed:", error.message);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState) await mongoose.disconnect();
}
