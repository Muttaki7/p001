/**
 * Saves the 6 listing screenshots (1920x1080) plus one for every other screen.
 * Needs a running, seeded app and SEED_PASSWORD / SEED_PIN.
 */
import "dotenv/config";
import { mkdirSync } from "node:fs";
import { chromium, type Page } from "@playwright/test";

const base = process.env.APP_URL ?? "http://localhost:3000";
const out = "screenshots";

async function shot(page: Page, path: string, name: string, theme: "light" | "dark" = "light") {
  await page.goto(base + path);
  await page.evaluate((t) => { localStorage.setItem("theme", t); document.documentElement.dataset.theme = t; }, theme);
  await page.screenshot({ path: `${out}/${name}.png` });
}

/** Opens the first record with the given status and returns its path. */
async function firstRecord(page: Page, list: string) {
  await page.goto(base + list);
  return (await page.getByRole("link", { name: "View" }).first().getAttribute("href"))!;
}

async function main() {
  const { SEED_PASSWORD, SEED_PIN } = process.env;
  if (!SEED_PASSWORD || !SEED_PIN) throw new Error("Set SEED_PASSWORD and SEED_PIN (the values used for seeding).");
  mkdirSync(`${out}/all`, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, reducedMotion: "reduce" });

  await shot(page, "/login", "all/01-login");
  await page.getByLabel("Email").fill("owner@example.com");
  await page.getByLabel("Password").fill(SEED_PASSWORD);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForURL("**/verify");
  await page.screenshot({ path: `${out}/all/02-two-factor-pin.png` });
  await page.locator('input[name="code"]').fill(SEED_PIN);
  await page.getByRole("button", { name: "Verify" }).click();
  await page.getByRole("heading", { name: "Dashboard" }).waitFor();

  await shot(page, "/", "1-dashboard");
  await shot(page, "/insights", "all/ai-analysis");
  await shot(page, "/m/finance", "2-finance");
  const order = await firstRecord(page, "/m/sales?status=APPROVED");
  await shot(page, order, "3-sales-order");
  await shot(page, "/m/inventory", "4-inventory");
  await shot(page, "/m/hr", "5-hr-employees");
  await shot(page, "/", "6-dashboard-dark", "dark");

  let n = 3;
  const all = async (path: string, name: string) => shot(page, path, `all/${String(n++).padStart(2, "0")}-${name}`);
  for (const key of ["finance", "sales", "purchasing", "inventory", "hr", "leave"]) {
    await all(`/m/${key}`, `${key}-list`);
    const record = await firstRecord(page, `/m/${key}${["finance", "sales", "purchasing", "leave"].includes(key) ? "?status=PENDING" : ""}`)
      .catch(() => firstRecord(page, `/m/${key}`));
    await all(record, `${key}-view`);
    await all(`/m/${key}/new`, `${key}-create`);
    const draft = ["inventory", "hr"].includes(key) ? record : await firstRecord(page, `/m/${key}?status=DRAFT`).catch(() => null);
    if (draft) await all(`${draft}/edit`, `${key}-edit`);
  }
  await all("/admin/users", "users-and-access");
  await all("/admin/settings", "settings");
  await all("/admin/audit", "audit-log");
  await all("/account", "my-account");

  await page.setViewportSize({ width: 390, height: 844 });
  await shot(page, "/", "all/phone-dashboard", "dark");
  await shot(page, "/m/sales", "all/phone-sales");
  await browser.close();
  console.log(`Screenshots saved in ./${out}`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
