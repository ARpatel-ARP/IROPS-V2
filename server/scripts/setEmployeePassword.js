import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Employee from "../models/Employee.js";
dotenv.config();
try {
  const { EMPLOYEE_EMAIL, INITIAL_PASSWORD } = process.env;
  if (!EMPLOYEE_EMAIL || !INITIAL_PASSWORD)
    throw new Error("Set EMPLOYEE_EMAIL and INITIAL_PASSWORD in .env.");
  if (INITIAL_PASSWORD.length < 8)
    throw new Error("Password must contain at least 8 characters.");
  await mongoose.connect(process.env.MONGO_URI);
  const employee = await Employee.findOne({
    email: EMPLOYEE_EMAIL.toLowerCase().trim(),
  });
  if (!employee) throw new Error("Employee not found.");
  employee.passwordHash = await bcrypt.hash(INITIAL_PASSWORD, 12);
  await employee.save();
  console.log(`Password successfully set for ${employee.email}.`);
} catch (e) {
  console.error("Password provisioning failed:", e.message);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState) await mongoose.disconnect();
}
