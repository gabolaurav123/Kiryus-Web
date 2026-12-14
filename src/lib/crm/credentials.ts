import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const HASH_PATTERN = /^scrypt\$16384\$8\$1\$[a-f0-9]{32}\$[a-f0-9]{128}$/;

export function isPasswordHash(value: string) {
  return HASH_PATTERN.test(value);
}

export function hashPassword(password: string, salt = randomBytes(16).toString("hex")) {
  if (password.length < 14 || password.length > 256) throw new Error("La contraseña debe tener entre 14 y 256 caracteres.");
  return encodePassword(password, salt);
}

// The hosting secret must resolve to the same hash on every replica and restart.
export function ownerPasswordHash(password: string, account: string) {
  if (password.length < 10 || password.length > 256) return "";
  return encodePassword(password, fingerprint("kiryus:owner:" + account).slice(0, 32));
}

function encodePassword(password: string, salt: string) {
  if (!/^[a-f0-9]{32}$/.test(salt)) throw new Error("Salt inválido.");
  const key = scryptSync(password, Buffer.from(salt, "hex"), 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return `scrypt$16384$8$1$${salt}$${key.toString("hex")}`;
}

export function verifyPassword(password: string, encoded: string) {
  if (!isPasswordHash(encoded) || password.length > 256) return false;
  const parts = encoded.split("$");
  const actual = scryptSync(password, Buffer.from(parts[4], "hex"), 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return timingSafeEqual(actual, Buffer.from(parts[5], "hex"));
}

export function fingerprint(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
