import "dotenv/config";
import { expect, type Page } from "@playwright/test";
import { createConnection } from "mariadb";

export async function smsCode(): Promise<string> {
  const u = new URL(process.env.TEST_DATABASE_URL!);
  const conn = await createConnection({ host: u.hostname, port: Number(u.port || 3306), user: u.username, password: decodeURIComponent(u.password), database: u.pathname.slice(1), allowPublicKeyRetrieval: true });
  const [row] = await conn.query("SELECT body FROM SmsOutbox ORDER BY id DESC LIMIT 1");
  await conn.end();
  return row.body.match(/\d{6}/)[0];
}

export async function signIn(page: Page, email: string) {
  await page.context().clearCookies();
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  const admin = email === "admin@example.com";
  await page.getByLabel("Password").fill(admin ? "Admin123" : "E2e-password-only");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForURL("**/verify");
  const sms = await page.getByRole("heading", { name: "Enter your SMS code" }).isVisible();
  await page.locator('input[name="code"]').fill(sms ? await smsCode() : admin ? "123456" : "246810");
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
}
