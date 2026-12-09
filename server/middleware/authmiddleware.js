import jwt from "jsonwebtoken";
import Employee from "../models/Employee.js";
export const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer "))
      return res
        .status(401)
        .json({ success: false, message: "Authentication required." });
    if (!process.env.JWT_SECRET)
      return res
        .status(500)
        .json({ success: false, message: "Authentication is not configured." });
    const decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    const employee = await Employee.findById(decoded.id).select(
      "-passwordHash",
    );
    if (!employee || !employee.isActive)
      return res
        .status(401)
        .json({ success: false, message: "Account unavailable." });
    req.employee = employee;
    next();
  } catch (e) {
    return res
      .status(401)
      .json({ success: false, message: "Invalid or expired token." });
  }
};
export const authorizeRoles =
  (...roles) =>
  (req, res, next) => {
    if (!req.employee || !req.employee.roles?.some((r) => roles.includes(r)))
      return res
        .status(403)
        .json({ success: false, message: "Insufficient permissions." });
    next();
  };
export const allowSelfOrRoles =
  (param = "id", ...roles) =>
  (req, res, next) => {
    if (
      req.employee?._id.toString() === req.params[param] ||
      req.employee?.roles?.some((r) => roles.includes(r))
    )
      return next();
    return res.status(403).json({ success: false, message: "Not permitted." });
  };
