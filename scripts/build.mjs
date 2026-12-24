import { spawnSync } from "node:child_process";
import path from "node:path";

const entries = {
  prisma: "prisma/build/index.js",
  next: "next/dist/bin/next",
  "opennextjs-cloudflare": "@opennextjs/cloudflare/dist/cli/index.js",
};

function run(command, args, env = process.env) {
  const script = path.join(process.cwd(), "node_modules", entries[command]);
  const result = spawnSync(process.execPath, [script, ...args], {
    stdio: "inherit",
    env,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run("prisma", ["generate"]);

// `opennextjs-cloudflare build` invokes `npm run build` to run Next.js.
// Use a guard so the Next.js build runs exactly once and the Cloudflare
// Worker bundle is always produced by `npm run build` (used by both Docker
// and Cloudflare Pages/Workers CI).
if (process.env.OPENNEXT_BUILD_STEP === "1") {
  run("next", ["build"]);
} else {
  run("opennextjs-cloudflare", ["build"], {
    ...process.env,
    OPENNEXT_BUILD_STEP: "1",
  });
}
