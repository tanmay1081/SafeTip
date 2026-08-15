import crypto from "crypto";
import { env } from "../env.js";

export function generateCitizenToken() {
  const tokenBody = crypto.randomBytes(6).toString("hex").toUpperCase();
  const parts = [tokenBody.slice(0, 4), tokenBody.slice(4, 8), tokenBody.slice(8, 12)];
  return `TIP-${parts.join("-")}`;
}

export function hashToken(rawToken) {
  return crypto
    .createHash("sha256")
    .update(`${rawToken}${env.tokenPepper}`)
    .digest("hex");
}
