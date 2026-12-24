import Link from "next/link";
import { money } from "../../lib/format";
import { requireUser } from "../../lib/session";
import { getSettings } from "../../lib/settings";
import { dashboardData } from "../../services/dashboard";

export default async function Dashboard() {
  const user = await requireUser();
  const settings = await getSettings();
  const { cards, trend, lowStock } = await dashboardData(user, settings.timeZone);
  const peak = Math.max(1, ...(trend ?? []).flatMap((t) => [t.income, t.expense]));
  return (
    <>
      <h1>Dashboard</h1>
      <div className="cards">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="card stat">
            <span className="muted">{c.label}</span>
            <strong>{c.money ? money(c.value, settings.currency) : c.value}</strong>
          </Link>
        ))}
      </div>
      {trend && (
        <section className="card">
          <h2>Approved income and expense, last 6 months ({settings.currency})</h2>
          <p className="legend"><i className="income" /> Income <i className="expense" /> Expense</p>
          <div className="chart">
            {trend.map((t) => (
              <div key={t.month} className="col">
                <div className="bars">
                  <div className="bar income" style={{ height: `${(t.income / peak) * 100}%` }} title={`Income ${money(t.income, settings.currency)}`} />
                  <div className="bar expense" style={{ height: `${(t.expense / peak) * 100}%` }} title={`Expense ${money(t.expense, settings.currency)}`} />
                </div>
                <span>{t.month}</span>
              </div>
            ))}
          </div>
        </section>
      )}
      {lowStock.length > 0 && (
        <section className="card table-wrap">
          <h2>Low stock</h2>
          <table>
            <thead><tr><th>Product</th><th>In stock</th><th>Reorder level</th></tr></thead>
            <tbody>
              {lowStock.map((p) => <tr key={p.id}><td><Link href={`/m/inventory/${p.id}`}>{p.name}</Link></td><td className="low">{p.quantity}</td><td>{p.reorderLevel}</td></tr>)}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}
