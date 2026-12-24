import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";

const derive = (secret: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(secret, salt, 64, (err, key) => (err ? reject(err) : resolve(key))));

export async function hashSecret(secret: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await derive(secret, salt)).toString("hex")}`;
}

export async function verifySecret(secret: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = await derive(secret, salt);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
export const newToken = () => randomBytes(32).toString("hex");
export const newOtp = () => String(randomInt(0, 1_000_000)).padStart(6, "0");
