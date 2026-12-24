/** Creates the first real owner account on an empty production database (no demo data). */
import "dotenv/config";
import { db } from "../src/lib/db";
import { hashSecret } from "../src/lib/password";

async function main() {
  const { OWNER_EMAIL: email, OWNER_PASSWORD: password, OWNER_PIN: pin, OWNER_NAME: name = "Owner" } = process.env;
  if (!email?.includes("@") || !password || password.length < 10 || !/^\d{6}$/.test(pin ?? "")) {
    throw new Error("Set OWNER_EMAIL, OWNER_PASSWORD (10+ characters) and OWNER_PIN (6 digits).");
  }
  if (await db.user.count()) throw new Error("Users already exist; add more from the Users screen.");
  await db.user.create({
    data: { email: email.toLowerCase(), name, role: "OWNER", passwordHash: await hashSecret(password), pinHash: await hashSecret(pin!) },
  });
  console.log("Owner created. Add departments and users after signing in.");
}
main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => db.$disconnect());
