/** Resets and seeds the test database, then serves a production build against it. */
import { execSync } from "node:child_process";
import { resetDatabase } from "../integration/setup";

async function main() {
  await resetDatabase();
  const { seed } = await import("../../prisma/seed");
  const { db } = await import("../../src/lib/db");
  await seed("E2e-password-only", "246810");
  // The first-sign-in change has its own integration test.
  await db.user.updateMany({ data: { mustChangePassword: false } });
  await db.$disconnect();
  const port = process.env.E2E_PORT ?? "3100";
  const env = { ...process.env, APP_URL: `http://localhost:${port}`, SMS_PROVIDER: "outbox", DEMO_MODE: "false", AI_BASE_URL: "", AI_MODEL: "" };
  execSync(`npm run build && npx next start -p ${port}`, { stdio: "inherit", env });
}
main().catch((e) => { console.error(e); process.exit(1); });
