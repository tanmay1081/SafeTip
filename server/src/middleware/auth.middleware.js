import jwt from "jsonwebtoken";
import { env } from "../env.js";

export function requireOfficer(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    const err = new Error("Missing or invalid authorization header");
    err.status = 401;
    return next(err);
  }

  const token = authHeader.replace("Bearer ", "").trim();

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    req.officer = decoded;
    return next();
  } catch {
    const err = new Error("Invalid or expired token");
    err.status = 401;
    return next(err);
  }
}
