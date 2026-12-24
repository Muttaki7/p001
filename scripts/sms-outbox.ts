import "dotenv/config";
import { db } from "../src/lib/db";

async function main() {
  const rows = await db.smsOutbox.findMany({ orderBy: { id: "desc" }, take: 5 });
  for (const r of rows) console.log(r.createdAt.toISOString(), r.phone, r.body);
  if (!rows.length) console.log("No messages yet.");
  await db.$disconnect();
}
main();
