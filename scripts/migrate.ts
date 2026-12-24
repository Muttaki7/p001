/** Applies prisma/migrations/*.sql once each, in file-name order. */
import "dotenv/config";
import { readdirSync, readFileSync } from "node:fs";
import { createConnection } from "mariadb";
import { dbConfig } from "../src/lib/db-config";

async function main() {
  const conn = await createConnection({ ...dbConfig(), multipleStatements: true });
  try {
    await conn.query("CREATE TABLE IF NOT EXISTS _migrations (name VARCHAR(191) PRIMARY KEY)");
    const done = new Set((await conn.query("SELECT name FROM _migrations")).map((r: { name: string }) => r.name));
    for (const file of readdirSync("prisma/migrations").filter((f) => f.endsWith(".sql")).sort()) {
      if (done.has(file)) continue;
      await conn.query(readFileSync(`prisma/migrations/${file}`, "utf8"));
      await conn.query("INSERT INTO _migrations (name) VALUES (?)", [file]);
      console.log("Applied", file);
    }
    console.log("Database is up to date.");
  } finally {
    await conn.end();
  }
}
main().catch((e) => { console.error(e.message); process.exit(1); });
