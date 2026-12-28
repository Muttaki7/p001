import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("pages need a login", async ({ page, request }) => {
  await page.goto("/m/finance");
  await expect(page).toHaveURL(/\/login/);
  expect((await request.get("/api/export/finance")).status()).toBe(401);
});

test("sales order: SMS login, create, approve, deliver", async ({ page }) => {
  await signIn(page, "staff@example.com");
  await page.goto("/m/sales/new");
  await page.getByLabel("Customer").fill("Browser Test Customer");
  await page.getByLabel("Product 1").selectOption({ index: 1 });
  await page.getByLabel("Quantity 1").fill("2");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: /SO-\d+/ })).toBeVisible();
  const url = page.url();
  await page.getByRole("button", { name: "Submit for approval" }).click();
  await expect(page.getByText("PENDING")).toBeVisible();

  await signIn(page, "manager@example.com");
  await page.goto(url);
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText("Decided by")).toBeVisible();
  await page.getByRole("button", { name: "Mark as delivered" }).click();
  await expect(page.getByRole("heading", { name: /DELIVERED/ })).toBeVisible();
});

test("validation message keeps the form", async ({ page }) => {
  await signIn(page, "admin@example.com");
  await page.goto("/m/finance/new");
  await page.getByLabel("Department").selectOption({ label: "Accounts" });
  await page.getByLabel("Type").selectOption("EXPENSE");
  await page.getByLabel("Category").selectOption("Rent");
  await page.getByLabel("Description").fill("Rent test");
  await page.getByLabel("Amount").fill("abc");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Amount" })).toBeVisible();
  await expect(page.getByLabel("Description")).toHaveValue("Rent test");
});

test("every module lists, filters and exports", async ({ page }) => {
  await signIn(page, "admin@example.com");
  for (const key of ["finance", "sales", "purchasing", "inventory", "hr", "leave"]) {
    await page.goto(`/m/${key}`);
    await expect(page.getByRole("button", { name: "Filter" })).toBeVisible();
    await expect(page.locator("tbody tr").first()).toBeVisible();
    const download = page.waitForEvent("download");
    await page.getByRole("link", { name: "Export CSV" }).click();
    expect((await download).suggestedFilename()).toBe(`${key}.csv`);
  }
});

test("auditor is read-only and staff cannot open admin pages", async ({ page }) => {
  await signIn(page, "auditor@example.com");
  await page.goto("/m/finance");
  await expect(page.getByRole("link", { name: "New" })).toHaveCount(0);
  await page.goto("/admin/audit");
  await expect(page.getByRole("heading", { name: "Audit log" })).toBeVisible();
  await signIn(page, "staff@example.com");
  expect((await page.goto("/admin/users"))!.status()).toBe(404);
  expect((await page.goto("/m/finance"))!.status()).toBe(404);
});

test("cards tilt toward the pointer, except with reduced motion", async ({ page }) => {
  await signIn(page, "admin@example.com");
  const card = page.locator(".stat").first();
  await card.hover({ position: { x: 5, y: 5 } });
  await expect(card).toHaveAttribute("style", /--rx/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await card.hover({ position: { x: 5, y: 5 } });
  await expect(card).not.toHaveAttribute("style", /--rx/);
});

test("AI analysis follows the user's access", async ({ page }) => {
  await signIn(page, "admin@example.com");
  await page.getByRole("link", { name: "AI Analysis" }).click();
  await expect(page.getByRole("heading", { name: "Unusual finance entries" })).toBeVisible();
  await expect(page.getByText("The assistant is off.")).toBeVisible();
  await signIn(page, "staff@example.com");
  await page.goto("/insights");
  await expect(page.getByRole("heading", { name: "Stock at risk in the next 30 days" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Unusual finance entries" })).toHaveCount(0);
});

test("theme toggle and phone layout", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, "admin@example.com");
  const before = await page.locator("html").getAttribute("data-theme");
  await page.getByRole("button", { name: "Light / Dark" }).click();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", before!);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("create an account from the sign-in page", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Create an account" }).click();
  await page.getByLabel("Full name").fill("Browser Visitor");
  await page.getByLabel("Email").fill("visitor@example.com");
  await page.getByLabel("Password (10+ characters)").fill("Visitor-pass-1");
  await page.getByLabel("Confirm password").fill("Visitor-pass-1");
  await page.getByLabel("6-digit PIN").fill("778899");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("status")).toContainText("Request received");
  await signIn(page, "admin@example.com");
  await page.goto("/admin/users");
  await expect(page.getByRole("row").filter({ hasText: "visitor@example.com" })).toContainText("Waiting for approval");
});
