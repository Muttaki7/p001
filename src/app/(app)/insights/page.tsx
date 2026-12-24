import Link from "next/link";
import { askAction } from "../../actions/assistant";
import { ActionForm } from "../../../components/ActionForm";
import { aiEnabled } from "../../../lib/ai";
import { money } from "../../../lib/format";
import { requireUser } from "../../../lib/session";
import { getSettings } from "../../../lib/settings";
import { insightsFor } from "../../../services/insights";

export default async function InsightsPage() {
  const user = await requireUser();
  const { currency, timeZone } = await getSettings();
  const { finance, stock, sellers, stale } = await insightsFor(user, timeZone);
  const estimate = (value: number | null) => (value === null ? "Not enough history" : money(value, currency));
  return (
    <>
      <h1>AI Analysis</h1>
      <p className="muted">Calculated on this server from the records you may see. Forecasts are estimates, not promises.</p>
      {finance && (
        <div className="cards">
          <div className="card stat"><span className="muted">Income forecast, this month</span><strong>{estimate(finance.income)}</strong></div>
          <div className="card stat"><span className="muted">Expense forecast, this month</span><strong>{estimate(finance.expense)}</strong></div>
          <div className="card stat"><span className="muted">Complete months used</span><strong>{finance.monthsUsed}</strong></div>
        </div>
      )}
      {finance && (
        <section className="card table-wrap">
          <h2>Unusual finance entries</h2>
          {finance.unusual.length ? (
            <table>
              <thead><tr><th>Entry</th><th>Category</th><th>Amount</th><th>Typical</th><th>Status</th></tr></thead>
              <tbody>{finance.unusual.map((e) => (
                <tr key={e.id}><td><Link href={`/m/finance/${e.id}`}>{e.ref}</Link></td><td>{e.category}</td><td className="low">{money(e.amount, currency)}</td><td>{money(e.typical, currency)}</td><td>{e.status}</td></tr>
              ))}</tbody>
            </table>
          ) : <p>Nothing stands out.</p>}
        </section>
      )}
      {stock && (
        <section className="card table-wrap">
          <h2>Stock at risk in the next 30 days</h2>
          {stock.length ? (
            <table>
              <thead><tr><th>Product</th><th>In stock</th><th>Sold in 90 days</th><th>Days left</th><th>Suggested order</th></tr></thead>
              <tbody>{stock.map((p) => (
                <tr key={p.id}><td><Link href={`/m/inventory/${p.id}`}>{p.name}</Link></td><td>{p.quantity}</td><td>{p.used}</td><td>{p.daysLeft ?? "No recent sales"}</td><td><strong>{p.reorder}</strong></td></tr>
              ))}</tbody>
            </table>
          ) : <p>No product is at risk.</p>}
        </section>
      )}
      {sellers && sellers.length > 0 && (
        <section className="card table-wrap">
          <h2>Top sellers, last 90 days</h2>
          <table>
            <thead><tr><th>Product</th><th>Quantity</th><th>Value</th></tr></thead>
            <tbody>{sellers.map((s) => <tr key={s.name}><td>{s.name}</td><td>{s.quantity}</td><td>{money(s.value, currency)}</td></tr>)}</tbody>
          </table>
        </section>
      )}
      {stale.length > 0 && (
        <section className="card">
          <h2>Waiting more than 7 days for approval</h2>
          <ul>{stale.map((s) => <li key={s.label}><Link href={s.href}>{s.label}: {s.count}</Link></li>)}</ul>
        </section>
      )}
      <section className="card">
        <h2>Ask the assistant</h2>
        {aiEnabled() ? (
          <ActionForm action={askAction} className="assistant">
            <label>Your question<textarea name="question" rows={3} maxLength={500} required placeholder="Which products should I reorder first?" /></label>
            <button>Ask</button>
            <p className="muted">Your question and summary figures are sent to the configured AI service. Answers can be wrong; check them.</p>
          </ActionForm>
        ) : (
          <p className="muted">The assistant is off. An administrator can connect a model with AI_BASE_URL and AI_MODEL (see HowToSetup.md). The analysis above works without it.</p>
        )}
      </section>
    </>
  );
}
