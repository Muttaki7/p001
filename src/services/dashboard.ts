import { db } from "../lib/db";
import { can, readScope } from "../lib/permissions";
import { today } from "../lib/format";
import type { CurrentUser } from "./auth-service";

/** Figures limited to what the actor is allowed to read. */
export async function dashboardData(user: CurrentUser, timeZone: string) {
  const month = today(timeZone).slice(0, 7);
  const [year, mm] = month.split("-").map(Number);
  const months = Array.from({ length: 6 }, (_, i) => new Date(Date.UTC(year, mm - 6 + i, 1)));
  const result: {
    cards: { label: string; value: number; money?: boolean; href: string }[];
    trend: { month: string; income: number; expense: number }[] | null;
    lowStock: { id: number; name: string; quantity: number; reorderLevel: number }[];
  } = { cards: [], trend: null, lowStock: [] };

  if (can(user, "finance", "view")) {
    const entries = await db.financeEntry.findMany({
      where: { AND: [readScope(user, "finance"), { status: "APPROVED", date: { gte: months[0] } }] },
      select: { type: true, amount: true, date: true },
    });
    result.trend = months.map((start) => {
      const key = start.toISOString().slice(0, 7);
      const sum = (type: string) => entries.filter((e) => e.type === type && e.date.toISOString().startsWith(key))
        .reduce((total, e) => total + Number(e.amount), 0);
      return { month: key, income: sum("INCOME"), expense: sum("EXPENSE") };
    });
    const current = result.trend[5];
    result.cards.push(
      { label: "Income this month", value: current.income, money: true, href: "/m/finance?type=INCOME" },
      { label: "Expense this month", value: current.expense, money: true, href: "/m/finance?type=EXPENSE" },
    );
  }
  const pending = async (label: string, key: "sales" | "purchasing" | "leave", model: any) => {
    if (!can(user, key, "view")) return;
    const value = await model.count({ where: { AND: [readScope(user, key), { status: "PENDING" }] } });
    result.cards.push({ label, value, href: `/m/${key}?status=PENDING` });
  };
  await pending("Sales awaiting approval", "sales", db.salesOrder);
  await pending("Purchases awaiting approval", "purchasing", db.purchaseOrder);
  await pending("Leave awaiting approval", "leave", db.leaveRequest);
  if (can(user, "hr", "view")) {
    const value = await db.employee.count({ where: { AND: [readScope(user, "hr"), { employment: "ACTIVE" }] } });
    result.cards.push({ label: "Active employees", value, href: "/m/hr" });
  }
  if (can(user, "inventory", "view")) {
    const products = await db.product.findMany({
      where: readScope(user, "inventory"), select: { id: true, name: true, quantity: true, reorderLevel: true },
    });
    const low = products.filter((p) => p.quantity <= p.reorderLevel);
    result.cards.push({ label: "Low stock products", value: low.length, href: "/m/inventory" });
    result.lowStock = low.sort((a, b) => a.quantity - b.quantity).slice(0, 8);
  }
  return result;
}
