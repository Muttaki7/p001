/** Gathers the figures for one user, limited to what that user may read. */
import { db } from "../lib/db";
import { can, readScope } from "../lib/permissions";
import { today } from "../lib/format";
import { forecastNext, stockRisks, unusualAmounts } from "./analytics";
import type { CurrentUser } from "./auth-service";

const DAY = 86_400_000;

async function financeInsights(user: CurrentUser, timeZone: string) {
  const [year, month] = today(timeZone).slice(0, 7).split("-").map(Number);
  const since = new Date(Date.UTC(year, month - 7, 1));
  const thisMonth = new Date(Date.UTC(year, month - 1, 1));
  const rows = await db.financeEntry.findMany({
    where: { AND: [readScope(user, "finance"), { status: { not: "REJECTED" }, date: { gte: since } }] },
    select: { id: true, ref: true, type: true, category: true, amount: true, date: true, status: true },
  });
  const entries = rows.map((r) => ({ ...r, amount: Number(r.amount) }));
  // Forecast from complete months with approved figures only.
  const closed = entries.filter((e) => e.status === "APPROVED" && e.date < thisMonth);
  const months = [...new Set(closed.map((e) => e.date.toISOString().slice(0, 7)))].sort();
  const series = (type: string) => months.map((m) =>
    closed.filter((e) => e.type === type && e.date.toISOString().startsWith(m)).reduce((sum, e) => sum + e.amount, 0));
  return {
    monthsUsed: months.length,
    income: forecastNext(series("INCOME")),
    expense: forecastNext(series("EXPENSE")),
    unusual: unusualAmounts(entries).slice(0, 10),
  };
}

async function soldSince(user: CurrentUser, since: Date) {
  return db.salesLine.findMany({
    where: { order: { AND: [readScope(user, "sales"), { status: "COMPLETED", decidedAt: { gte: since } }] } },
    select: { productId: true, quantity: true, unitPrice: true, product: { select: { name: true } } },
  });
}

async function stockInsights(user: CurrentUser) {
  const products = await db.product.findMany({
    where: readScope(user, "inventory"),
    select: { id: true, name: true, quantity: true, reorderLevel: true },
  });
  // Stock usage comes from deliveries of the products the user can already see.
  const usage = await db.stockMovement.groupBy({
    by: ["productId"],
    where: { productId: { in: products.map((p) => p.id) }, delta: { lt: 0 }, createdAt: { gte: new Date(Date.now() - 90 * DAY) } },
    _sum: { delta: true },
  });
  const used = new Map(usage.map((u) => [u.productId, -(u._sum.delta ?? 0)]));
  return stockRisks(products.map((p) => ({ ...p, used: used.get(p.id) ?? 0 }))).slice(0, 10);
}

async function topSellers(user: CurrentUser) {
  const totals = new Map<number, { name: string; quantity: number; value: number }>();
  for (const line of await soldSince(user, new Date(Date.now() - 90 * DAY))) {
    const row = totals.get(line.productId) ?? { name: line.product.name, quantity: 0, value: 0 };
    row.quantity += line.quantity;
    row.value += line.quantity * Number(line.unitPrice);
    totals.set(line.productId, row);
  }
  return [...totals.values()].sort((a, b) => b.value - a.value).slice(0, 5);
}

async function staleApprovals(user: CurrentUser) {
  const before = new Date(Date.now() - 7 * DAY);
  const sources = [
    ["sales", "Sales orders", db.salesOrder], ["purchasing", "Purchase orders", db.purchaseOrder],
    ["finance", "Finance entries", db.financeEntry], ["leave", "Leave requests", db.leaveRequest],
  ] as const;
  const result: { label: string; href: string; count: number }[] = [];
  for (const [key, label, model] of sources) {
    if (!can(user, key, "view")) continue;
    const count = await (model as typeof db.salesOrder).count({
      where: { AND: [readScope(user, key), { status: "PENDING", createdAt: { lt: before } }] },
    });
    if (count) result.push({ label, href: `/m/${key}?status=PENDING`, count });
  }
  return result;
}

export async function insightsFor(user: CurrentUser, timeZone: string) {
  const [finance, stock, sellers, stale] = await Promise.all([
    can(user, "finance", "view") ? financeInsights(user, timeZone) : null,
    can(user, "inventory", "view") ? stockInsights(user) : null,
    can(user, "sales", "view") ? topSellers(user) : null,
    staleApprovals(user),
  ]);
  return { finance, stock, sellers, stale };
}
export type Insights = Awaited<ReturnType<typeof insightsFor>>;
