/** Rebuilds the schema in TEST_DATABASE_URL from empty, then seeds it. */
import "dotenv/config";
import { execSync } from "node:child_process";
import { createConnection } from "mariadb";

if (!process.env.TEST_DATABASE_URL) throw new Error("Set TEST_DATABASE_URL to a database that may be wiped.");
if (process.env.TEST_DATABASE_URL === process.env.DATABASE_URL) throw new Error("TEST_DATABASE_URL must differ from DATABASE_URL.");
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;

export async function resetDatabase() {
  const { dbConfig } = await import("../../src/lib/db-config");
  const conn = await createConnection({ ...dbConfig(), multipleStatements: true });
  const tables = await conn.query("SELECT table_name AS name FROM information_schema.tables WHERE table_schema = DATABASE()");
  await conn.query("SET FOREIGN_KEY_CHECKS=0");
  for (const t of tables) await conn.query(`DROP TABLE \`${t.name}\``);
  await conn.query("SET FOREIGN_KEY_CHECKS=1");
  await conn.end();
  execSync("npx tsx scripts/migrate.ts", { env: process.env, stdio: "pipe" });
}
