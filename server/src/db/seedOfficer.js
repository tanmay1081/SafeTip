import bcrypt from "bcryptjs";
import { env } from "../env.js";
import { pool } from "./pool.js";
import { initDatabase } from "./initDb.js";

async function seedOfficer() {
  await initDatabase();

  const email = env.defaultOfficerEmail.toLowerCase().trim();
  const existing = await pool.query("SELECT id FROM officers WHERE email = $1", [email]);

  if (existing.rows.length) {
    console.log("Default officer already exists");
    await pool.end();
    return;
  }

  const passwordHash = await bcrypt.hash(env.defaultOfficerPassword, 10);

  await pool.query(
    `INSERT INTO officers (email, password_hash, zone)
     VALUES ($1, $2, $3)`,
    [email, passwordHash, env.defaultOfficerZone]
  );

  console.log("Default officer created:", email);
  await pool.end();
}

seedOfficer().catch(async (error) => {
  console.error("Failed to seed officer", error);
  await pool.end();
  process.exit(1);
});
