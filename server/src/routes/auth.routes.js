import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../db/pool.js";
import { env } from "../env.js";

const authRouter = express.Router();

authRouter.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      const err = new Error("Email and password are required");
      err.status = 400;
      throw err;
    }

    const result = await pool.query(
      "SELECT id, email, zone, password_hash FROM officers WHERE email = $1",
      [email.toLowerCase().trim()]
    );

    if (!result.rows.length) {
      const err = new Error("Invalid credentials");
      err.status = 401;
      throw err;
    }

    const officer = result.rows[0];
    const isValid = await bcrypt.compare(password, officer.password_hash);
    if (!isValid) {
      const err = new Error("Invalid credentials");
      err.status = 401;
      throw err;
    }

    const token = jwt.sign(
      {
        id: officer.id,
        email: officer.email,
        zone: officer.zone
      },
      env.jwtSecret,
      { expiresIn: "8h" }
    );

    res.json({
      token,
      officer: {
        id: officer.id,
        email: officer.email,
        zone: officer.zone
      }
    });
  } catch (error) {
    next(error);
  }
});

export { authRouter };
