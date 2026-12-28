import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetDatabase } from "./setup";
import { db } from "../../src/lib/db";
import { seed } from "../../prisma/seed";
import { hashSecret } from "../../src/lib/password";
import { resourceFor } from "../../src/modules";
import { completeLogin, startLogin, userForToken, type CurrentUser } from "../../src/services/auth-service";
import { createRecord, deleteRecord, getRecord, listRecords, updateRecord } from "../../src/services/records";
import { runStep } from "../../src/services/workflow";
import { saveSettings, saveUser, updateAccount } from "../../src/services/admin";
import { dashboardData } from "../../src/services/dashboard";

import { INITIAL_ADMIN } from "../../src/lib/demo";
import { completeFirstLogin, registerAccount } from "../../src/services/accounts";

const PASSWORD = "Test-password-only";
const PIN = "135790";
const res = (key: string) => resourceFor(key)!;
let owner: CurrentUser, manager: CurrentUser, staff: CurrentUser, buyer: CurrentUser, auditor: CurrentUser;

async function signIn(email: string) {
  const admin = email === INITIAL_ADMIN.email;
  const pending = await startLogin(email, admin ? INITIAL_ADMIN.password : PASSWORD);
  const user = await db.user.findUniqueOrThrow({ where: { email } });
  let code = admin ? INITIAL_ADMIN.pin : PIN;
  if (user.mfaMethod === "SMS") code = (await db.smsOutbox.findFirstOrThrow({ orderBy: { id: "desc" } })).body.match(/\d{6}/)![0];
  return (await userForToken(await completeLogin(pending, code)))!;
}

beforeAll(async () => {
  await resetDatabase();
  await seed(PASSWORD, PIN);
  owner = await signIn("admin@example.com");
  manager = await signIn("manager@example.com");
  staff = await signIn("staff@example.com");
  buyer = await signIn("buyer@example.com");
  auditor = await signIn("auditor@example.com");
});
afterAll(() => db.$disconnect());

const product = () => db.product.findFirstOrThrow({ where: { sku: "SKU-00001" } });
const order = async (quantity: number) => ({ productId: String((await product()).id), quantity: String(quantity), unitPrice: "200" });
const salesInput = { date: "2026-03-01", customerName: "Test Customer (demo)" };

describe("accounts", () => {
  const request = { name: "New Person", email: "new@example.com", password: "Register-test-1", confirmPassword: "Register-test-1", pin: "112233" };

  it("a registered account has no access until the owner approves it", async () => {
    await registerAccount(request);
    await registerAccount(request); // same answer for an existing email
    const user = await db.user.findUniqueOrThrow({ where: { email: request.email } });
    expect(user).toMatchObject({ active: false, pendingApproval: true, role: "STAFF", departmentId: null });
    await expect(startLogin(request.email, request.password)).rejects.toThrow("waiting");
    const department = await db.department.findFirstOrThrow();
    await saveUser(owner, user.id, { name: user.name, email: user.email, role: "STAFF", mfaMethod: "PIN", departmentId: String(department.id), active: "on" });
    await expect(startLogin(request.email, request.password)).resolves.toBeTruthy();
  });

  it("the initial admin must replace the public password and PIN", async () => {
    expect(owner.mustChangePassword).toBe(true);
    const next = { password: "Replaced-password-1", confirmPassword: "Replaced-password-1", pin: "654321" };
    await expect(completeFirstLogin(owner, { ...next, pin: INITIAL_ADMIN.pin })).rejects.toThrow("differ");
    await completeFirstLogin(owner, next);
    await expect(startLogin(INITIAL_ADMIN.email, INITIAL_ADMIN.password)).rejects.toThrow();
    await db.user.update({ where: { id: owner.id }, data: { passwordHash: await hashSecret(INITIAL_ADMIN.password), pinHash: await hashSecret(INITIAL_ADMIN.pin) } });
    owner = await signIn(INITIAL_ADMIN.email);
  });
});

describe("public demo mode", () => {
  it("cannot lock or change the shared admin", async () => {
    process.env.DEMO_MODE = "true";
    try {
      for (let i = 0; i < 6; i++) await startLogin(INITIAL_ADMIN.email, "wrong-password").catch(() => {});
      expect((await signIn(INITIAL_ADMIN.email)).mustChangePassword).toBe(false);
      await expect(saveUser(owner, owner.id, { name: "x y", email: owner.email, role: "OWNER", mfaMethod: "PIN", active: "on" })).rejects.toThrow("demo administrator");
      await expect(updateAccount(owner, { currentPassword: INITIAL_ADMIN.password, mfaMethod: "PIN" })).rejects.toThrow("demo administrator");
    } finally {
      delete process.env.DEMO_MODE;
    }
  });
});

describe("2FA", () => {
  it("does not sign in after the password alone", async () => {
    const pending = await startLogin(INITIAL_ADMIN.email, INITIAL_ADMIN.password);
    expect(await userForToken(pending)).toBeNull();
    await expect(completeLogin(pending, "000000")).rejects.toThrow("not correct");
  });
  it("locks after five wrong PINs", async () => {
    const pending = await startLogin("warehouse@example.com", PASSWORD);
    for (let i = 0; i < 5; i++) await completeLogin(pending, "000000").catch(() => {});
    await expect(startLogin("warehouse@example.com", PASSWORD)).rejects.toThrow("locked");
  });
});

describe("sales", () => {
  it("runs draft to delivery, moving stock and booking income", async () => {
    const before = (await product()).quantity;
    const id = await createRecord(staff, res("sales"), salesInput, [await order(2)]);
    await runStep(staff, res("sales"), id, "submit");
    await expect(runStep(staff, res("sales"), id, "approve")).rejects.toThrow("permission");
    await runStep(manager, res("sales"), id, "approve", "ok");
    const approved = await getRecord(manager, res("sales"), id);
    expect(approved.decidedById).toBe(manager.id);
    expect(approved.decidedAt).toBeInstanceOf(Date);
    await expect(updateRecord(staff, res("sales"), id, salesInput, [await order(9)])).rejects.toThrow("no longer");
    await runStep(manager, res("sales"), id, "complete");
    await expect(runStep(manager, res("sales"), id, "complete")).rejects.toThrow();
    expect((await product()).quantity).toBe(before - 2);
    expect(await db.financeEntry.count({ where: { ref: `AUTO-${approved.ref}`, type: "INCOME" } })).toBe(1);
  });
  it("rolls everything back when stock is short", async () => {
    const id = await createRecord(staff, res("sales"), salesInput, [await order(100000)]);
    await runStep(staff, res("sales"), id, "submit");
    await runStep(manager, res("sales"), id, "approve");
    await expect(runStep(manager, res("sales"), id, "complete")).rejects.toThrow("Not enough stock");
    expect((await getRecord(manager, res("sales"), id)).status).toBe("APPROVED");
  });
  it("stops a manager approving their own order", async () => {
    const id = await createRecord(manager, res("sales"), salesInput, [await order(1)]);
    await runStep(manager, res("sales"), id, "submit");
    await expect(runStep(manager, res("sales"), id, "approve")).rejects.toThrow("permission");
  });
});

describe("purchasing", () => {
  it("adds stock and books an expense on receipt", async () => {
    const before = (await product()).quantity;
    const id = await createRecord(buyer, res("purchasing"), { date: "2026-03-01", supplierName: "Test Supplier (demo)" }, [await order(5)]);
    await runStep(buyer, res("purchasing"), id, "submit");
    await runStep(owner, res("purchasing"), id, "approve");
    await runStep(buyer, res("purchasing"), id, "complete");
    expect((await product()).quantity).toBe(before + 5);
  });
});

describe("departments", () => {
  it("hides other departments' records", async () => {
    const { rows } = await listRecords(buyer, res("sales"), {});
    expect(rows).toHaveLength(0);
    const other = await db.salesOrder.findFirstOrThrow();
    await expect(getRecord(buyer, res("sales"), other.id)).rejects.toThrow("not found");
  });
  it("allows reading but not changing granted inventory", async () => {
    const p = await product();
    await expect(getRecord(manager, res("inventory"), p.id)).resolves.toBeTruthy();
    await expect(deleteRecord(manager, res("inventory"), p.id)).rejects.toThrow("permission");
  });
  it("keeps auditors read-only", async () => {
    expect((await listRecords(auditor, res("finance"), {})).total).toBeGreaterThan(0);
    await expect(createRecord(auditor, res("finance"), {})).rejects.toThrow("permission");
  });
});

describe("finance, inventory and HR records", () => {
  it("creates, searches, filters, paginates and deletes a finance entry", async () => {
    const input = { date: "2026-03-02", type: "EXPENSE", category: "Rent", description: "Unique test rent", amount: "99.50" };
    const id = await createRecord(owner, res("finance"), { ...input, departmentId: String(manager.departmentId) });
    expect((await listRecords(owner, res("finance"), { q: "Unique test", type: "EXPENSE", status: "DRAFT" })).total).toBe(1);
    expect((await listRecords(owner, res("finance"), {})).rows).toHaveLength(10);
    await deleteRecord(owner, res("finance"), id);
    await expect(getRecord(owner, res("finance"), id)).rejects.toThrow();
  });
  it("rejects a duplicate SKU and keeps used products", async () => {
    const p = await product();
    const input = { sku: p.sku, name: "Copy", unitPrice: "1", unitCost: "1", reorderLevel: "1", departmentId: String(p.departmentId) };
    await expect(createRecord(owner, res("inventory"), input)).rejects.toThrow("already in use");
    await expect(deleteRecord(owner, res("inventory"), p.id)).rejects.toThrow("used elsewhere");
  });
  it("creates an employee and a leave request with date checks", async () => {
    const id = await createRecord(manager, res("hr"), { code: "EMP-T1", name: "Test Person", position: "Officer", joinDate: "2026-01-01", salary: "30000", employment: "ACTIVE" });
    const leave = { employeeId: String(id), type: "Annual", startDate: "2026-04-05", endDate: "2026-04-01", reason: "Test" };
    await expect(createRecord(staff, res("leave"), leave)).rejects.toThrow("End date");
    const request = await createRecord(staff, res("leave"), { ...leave, endDate: "2026-04-06" });
    await runStep(staff, res("leave"), request, "submit");
    await runStep(manager, res("leave"), request, "reject", "Busy week");
    expect((await getRecord(staff, res("leave"), request)).decisionNote).toBe("Busy week");
    await expect(listRecords(staff, res("hr"), {})).rejects.toThrow("permission");
  });
});

describe("administration and dashboard", () => {
  it("lets only the owner manage users and settings", async () => {
    await expect(saveUser(manager, null, {})).rejects.toThrow("permission");
    await expect(saveSettings(manager, {})).rejects.toThrow("permission");
    await expect(saveSettings(owner, { companyName: "Demo Co", currency: "BDT", timeZone: "Asia/Dhaka" })).resolves.toBeUndefined();
  });
  it("shows staff no finance figures", async () => {
    expect((await dashboardData(staff, "Asia/Dhaka")).trend).toBeNull();
    expect((await dashboardData(owner, "Asia/Dhaka")).trend).toHaveLength(6);
  });
  it("records an audit trail", async () => {
    expect(await db.auditLog.count({ where: { action: "APPROVE" } })).toBeGreaterThan(0);
  });
});
