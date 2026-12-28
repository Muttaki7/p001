/** Synthetic demo data. Safe to run on an empty database only. */
import "dotenv/config";
import { randomBytes, randomInt } from "node:crypto";
import { db } from "../src/lib/db";
import { hashSecret } from "../src/lib/password";
import { INITIAL_ADMIN } from "../src/lib/demo";

const day = (offset: number) => new Date(new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10));
const pick = <T>(list: T[], i: number) => list[i % list.length];
const pad = (n: number) => String(n).padStart(5, "0");

export async function seed(password: string, pin: string) {
  if (await db.user.count()) return false;
  const [sales, warehouse, procurement, accounts] = await Promise.all(
    ["Sales", "Warehouse", "Procurement", "Accounts"].map((name) => db.department.create({ data: { name } })));
  const passwordHash = await hashSecret(password);
  const pinHash = await hashSecret(pin);
  const person = (email: string, name: string, role: "OWNER" | "MANAGER" | "STAFF" | "AUDITOR", departmentId: number | null, sms = false) =>
    db.user.create({ data: { email, name, role, departmentId, passwordHash, pinHash, phone: sms ? "+8800000000000" : null, mfaMethod: sms ? "SMS" : "PIN" } });
  const owner = await db.user.create({
    data: {
      email: INITIAL_ADMIN.email, name: "Administrator", role: "OWNER", mustChangePassword: true,
      passwordHash: await hashSecret(INITIAL_ADMIN.password), pinHash: await hashSecret(INITIAL_ADMIN.pin),
    },
  });
  const salesBoss = await person("manager@example.com", "Sales Manager", "MANAGER", sales.id);
  const salesStaff = await person("staff@example.com", "Sales Staff", "STAFF", sales.id, true);
  const buyer = await person("buyer@example.com", "Procurement Manager", "MANAGER", procurement.id);
  const keeper = await person("warehouse@example.com", "Warehouse Manager", "MANAGER", warehouse.id);
  await person("auditor@example.com", "Demo Auditor", "AUDITOR", null);
  // Sales and Procurement may read the warehouse catalogue.
  for (const u of [salesBoss, salesStaff, buyer]) {
    await db.grant.create({ data: { userId: u.id, departmentId: warehouse.id, module: "inventory" } });
  }

  const names = ["A4 Paper Ream", "Ball Pen Box", "Stapler", "Office Chair", "Desk Lamp", "USB Cable", "Keyboard", "Mouse",
    "Monitor 24in", "Router", "Printer Toner", "Whiteboard", "Extension Cord", "File Folder", "Water Dispenser"];
  const products: Awaited<ReturnType<typeof db.product.create>>[] = [];
  for (const [i, name] of names.entries()) {
    const cost = 120 + ((i * 387) % 4200);
    products.push(await db.product.create({
      data: { sku: `SKU-${pad(i + 1)}`, name, unitCost: cost, unitPrice: Math.round(cost * 1.3), quantity: i % 5 === 2 ? 4 : 40 + i * 3, reorderLevel: 10, departmentId: warehouse.id, createdById: keeper.id },
    }));
  }

  const statuses = ["APPROVED", "PENDING", "DRAFT", "REJECTED", "APPROVED"] as const;
  const decided = (status: string, by: number) => (status === "APPROVED" || status === "REJECTED" ? { decidedById: by, decidedAt: new Date() } : {});
  for (let i = 0; i < 14; i++) {
    for (const kind of ["sales", "purchase"] as const) {
      const product = pick(products, i + (kind === "sales" ? 0 : 3));
      const quantity = 1 + (i % 4);
      const status = pick([...statuses], i);
      const price = kind === "sales" ? product.unitPrice : product.unitCost;
      const data = {
        ref: `${kind === "sales" ? "SO" : "PO"}-${pad(i + 1)}`, date: day(-i * 3), status,
        total: Number(price) * quantity, departmentId: kind === "sales" ? sales.id : procurement.id,
        createdById: kind === "sales" ? salesStaff.id : owner.id, ...decided(status, owner.id),
        lines: { create: [{ productId: product.id, quantity, unitPrice: price }] },
      };
      if (kind === "sales") await db.salesOrder.create({ data: { ...data, customerName: pick(["Acme Traders (demo)", "Blue River Store (demo)", "Northwind Mart (demo)"], i) } });
      else await db.purchaseOrder.create({ data: { ...data, supplierName: pick(["Sample Supplies (demo)", "Example Imports (demo)"], i) } });
    }
  }
  let entry = 0;
  for (let month = 0; month < 6; month++) {
    for (const [type, category, amount, departmentId] of [
      ["INCOME", "Sales", 180000 + ((month * 37) % 5) * 22000, sales.id],
      ["EXPENSE", "Purchases", 95000 + ((month * 13) % 4) * 14000, procurement.id],
      ["EXPENSE", "Rent", 45000, accounts.id],
    ] as const) {
      entry++;
      await db.financeEntry.create({
        data: { ref: `FIN-${pad(entry)}`, date: month === 0 ? day(0) : day(-month * 30), type, category, description: `${category} (demo)`, amount, departmentId, createdById: owner.id, status: "APPROVED", decidedById: owner.id, decidedAt: new Date() },
      });
    }
  }
  for (const [status, description, amount] of [["PENDING", "Delivery van fuel (demo)", 6500], ["DRAFT", "Office internet bill (demo)", 3200]] as const) {
    entry++;
    await db.financeEntry.create({
      data: { ref: `FIN-${pad(entry)}`, date: day(0), type: "EXPENSE", category: "Utilities", description, amount, departmentId: accounts.id, createdById: owner.id, status },
    });
  }
  await db.financeEntry.create({
    data: { ref: `FIN-${pad(++entry)}`, date: day(0), type: "EXPENSE", category: "Rent", description: "Unexpected rent charge (demo)", amount: 190000, departmentId: accounts.id, createdById: owner.id, status: "PENDING", createdAt: day(-10) },
  });
  // Past deliveries, so stock forecasts have history.
  await db.stockMovement.createMany({
    data: [2, 7, 11, 4].map((i, n) => ({ productId: products[i].id, delta: -(30 + n * 9), ref: "DEMO", userId: keeper.id, createdAt: day(-20 - n) })),
  });
  const departments = [sales, warehouse, procurement, accounts];
  for (let i = 0; i < 16; i++) {
    const departmentId = pick(departments, i).id;
    const employee = await db.employee.create({
      data: { code: `EMP-${pad(i + 1)}`, name: `Demo Employee ${i + 1}`, position: pick(["Executive", "Officer", "Assistant"], i), email: `employee${i + 1}@example.com`, joinDate: day(-200 - i * 40), salary: 28000 + i * 1500, employment: "ACTIVE", departmentId, createdById: owner.id },
    });
    if (i < 12) {
      const status = pick([...statuses], i + 1);
      await db.leaveRequest.create({
        data: { employeeId: employee.id, type: pick(["Annual", "Casual", "Sick"], i), startDate: day(i + 2), endDate: day(i + 3), reason: "Family programme (demo)", departmentId, createdById: departmentId === sales.id ? salesStaff.id : owner.id, status, ...decided(status, owner.id) },
      });
    }
  }
  const approved = await db.salesOrder.findMany({ where: { status: "APPROVED" }, select: { id: true } });
  await db.auditLog.createMany({
    data: approved.map((o) => ({ userId: owner.id, userName: owner.name, action: "APPROVE", entity: "Sales order", entityId: String(o.id), detail: "Demo data" })),
  });
  return true;
}

if (process.argv[1]?.endsWith("seed.ts")) {
  const password = process.env.SEED_PASSWORD || randomBytes(9).toString("base64url");
  const pin = process.env.SEED_PIN || String(randomInt(100000, 1000000));
  seed(password, pin)
    .then((created) => console.log(created
      ? `Demo data created.\nAdmin: ${INITIAL_ADMIN.email}  Password: ${INITIAL_ADMIN.password}  PIN: ${INITIAL_ADMIN.pin}\nOther demo accounts: password ${password}  PIN ${pin}`
      : "Database already has users; nothing changed."))
    .catch((e) => { console.error(e.message); process.exitCode = 1; })
    .finally(() => db.$disconnect());
}
