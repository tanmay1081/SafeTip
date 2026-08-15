import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootEnvPath = path.resolve(__dirname, "../../.env");

dotenv.config({ path: rootEnvPath });
dotenv.config();

const required = [
  "DATABASE_URL",
  "JWT_SECRET",
  "TOKEN_PEPPER",
  "ENCRYPTION_KEY"
];

const missing = required.filter((key) => !process.env[key]);

if (missing.length) {
  throw new Error(
    `Missing required environment variables: ${missing.join(", ")}. ` +
      `Create / update .env at project root (copy from .env.example).`
  );
}

if (process.env.ENCRYPTION_KEY && process.env.ENCRYPTION_KEY.length !== 32) {
  throw new Error("ENCRYPTION_KEY must be exactly 32 characters for AES-256-GCM");
}

export const env = {
  port: Number(process.env.PORT || 4000),
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  tokenPepper: process.env.TOKEN_PEPPER,
  encryptionKey: process.env.ENCRYPTION_KEY,
  defaultOfficerEmail: process.env.DEFAULT_OFFICER_EMAIL || "officer@safetip.gov.in",
  defaultOfficerPassword: process.env.DEFAULT_OFFICER_PASSWORD || "Officer@123",
  defaultOfficerZone: process.env.DEFAULT_OFFICER_ZONE || "Delhi-North"
};
