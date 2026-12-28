/** Creates the first owner account on an empty production database (no demo data). */
import "dotenv/config";
import { db } from "../src/lib/db";
import { INITIAL_ADMIN } from "../src/lib/demo";
import { hashSecret } from "../src/lib/password";

async function main() {
  const { OWNER_EMAIL, OWNER_PASSWORD, OWNER_PIN, OWNER_NAME: name = "Administrator" } = process.env;
  const custom = !!(OWNER_EMAIL || OWNER_PASSWORD || OWNER_PIN);
  const { email, password, pin } = custom
    ? { email: OWNER_EMAIL ?? "", password: OWNER_PASSWORD ?? "", pin: OWNER_PIN ?? "" }
    : INITIAL_ADMIN;
  if (custom && (!email.includes("@") || password.length < 10 || !/^\d{6}$/.test(pin))) {
    throw new Error("Set all of OWNER_EMAIL, OWNER_PASSWORD (10+ characters) and OWNER_PIN (6 digits), or none.");
  }
  if (await db.user.count()) throw new Error("Users already exist; add more from the Users screen.");
  await db.user.create({
    data: {
      email: email.toLowerCase(), name, role: "OWNER", mustChangePassword: !custom,
      passwordHash: await hashSecret(password), pinHash: await hashSecret(pin),
    },
  });
  console.log(custom
    ? "Owner created."
    : `Owner created: ${email} / ${password} / PIN ${pin}. You must change these at first sign-in.`);
}
main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => db.$disconnect());
