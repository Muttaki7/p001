/** Lists dependency licences and fails on ones that would block commercial resale. */
import { existsSync, readFileSync } from "node:fs";

const lock = JSON.parse(readFileSync("package-lock.json", "utf8")).packages;
const count = {};
const review = [];
let blocked = false;
for (const [path, info] of Object.entries(lock)) {
  if (!path || !existsSync(`${path}/package.json`)) continue;
  const pkg = JSON.parse(readFileSync(`${path}/package.json`, "utf8"));
  const licence = typeof pkg.license === "string" ? pkg.license : "UNKNOWN";
  count[licence] = (count[licence] ?? 0) + 1;
  if (/LGPL|MPL|UNKNOWN/.test(licence)) review.push(`${pkg.name}@${pkg.version}: ${licence}${info.dev ? " (dev only)" : ""}`);
  else if (/GPL|SSPL|BUSL|NC\b/.test(licence) && !/ OR /.test(licence)) { console.error("BLOCKED", pkg.name, licence); blocked = true; }
}
console.log(count);
console.log("Review (weak copyleft or unlisted):\n" + review.join("\n"));
process.exit(blocked ? 1 : 0);
