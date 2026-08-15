import crypto from "crypto";
import { env } from "../env.js";

const keyBuffer = Buffer.from(env.encryptionKey, "utf8");

export function encryptTip(plainText) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv("aes-256-gcm", keyBuffer, iv);
  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final()
  ]);
  const authTag = cipher.getAuthTag();

  return {
    iv: iv.toString("hex"),
    authTag: authTag.toString("hex"),
    cipherText: encrypted.toString("hex")
  };
}

export function decryptTip({ iv, authTag, cipherText }) {
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    keyBuffer,
    Buffer.from(iv, "hex")
  );
  decipher.setAuthTag(Buffer.from(authTag, "hex"));

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(cipherText, "hex")),
    decipher.final()
  ]);

  return decrypted.toString("utf8");
}
