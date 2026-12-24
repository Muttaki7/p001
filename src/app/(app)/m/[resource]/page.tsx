import Link from "next/link";
import { Badge, fieldText } from "../../../../components/display";
import { db } from "../../../../lib/db";
import { money } from "../../../../lib/format";
import { can } from "../../../../lib/permissions";
import { listRecords, type Query } from "../../../../services/records";
import { loadModule } from "./load";

export default async function ListPage({ params, searchParams }: { params: Promise<{ resource: string }>; searchParams: Promise<Query> }) {
  const { user, resource, settings } = await loadModule((await params).resource);
  const query = await searchParams;
  const [{ rows, total, page, pages }, departments] = await Promise.all([
    listRecords(user, resource, query),
    db.department.findMany({ orderBy: { name: "asc" } }),
  ]);
  const columns = resource.fields.filter((f) => f.list);
  const link = (extra: Record<string, string>) =>
    new URLSearchParams(Object.entries({ ...query, ...extra }).filter((e): e is [string, string] => !!e[1])).toString();
  return (
    <>
      <div className="row between">
        <h1>{resource.title}</h1>
        <div className="row">
          <a className="button ghost" href={`/api/export/${resource.key}?${link({ page: "" })}`}>Export CSV</a>
          {can(user, resource.key, "create") && <Link className="button" href={`/m/${resource.key}/new`}>New</Link>}
        </div>
      </div>
      <form className="card filters" method="get">
        <input name="q" placeholder="Search" aria-label="Search" defaultValue={query.q} />
        {resource.workflow && (
          <select name="status" aria-label="Status" defaultValue={query.status}>
            <option value="">All statuses</option>
            {["DRAFT", "PENDING", "APPROVED", "REJECTED", ...(resource.lines ? ["COMPLETED"] : [])].map((s) => <option key={s} value={s}>{s === "COMPLETED" ? resource.lines!.label.toUpperCase() : s}</option>)}
          </select>
        )}
        {resource.fields.filter((f) => f.filter).map((f) => (
          <select key={f.name} name={f.name} aria-label={f.label} defaultValue={query[f.name]}>
            <option value="">All: {f.label}</option>
            {f.options!.map((o) => <option key={o}>{o}</option>)}
          </select>
        ))}
        <select name="department" aria-label="Department" defaultValue={query.department}>
          <option value="">All departments</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        {resource.dateField && (
          <>
            <input type="date" name="from" aria-label="From date" defaultValue={query.from} />
            <input type="date" name="to" aria-label="To date" defaultValue={query.to} />
          </>
        )}
        <button type="submit">Filter</button>
        <Link className="button ghost" href={`/m/${resource.key}`}>Clear</Link>
      </form>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              {resource.refPrefix && <th>Reference</th>}
              {columns.map((f) => <th key={f.name}>{f.label}</th>)}
              {resource.lines && <th>Total</th>}
              {resource.key === "inventory" && <th>In stock</th>}
              <th>Department</th>
              {resource.workflow && <th>Status</th>}
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                {resource.refPrefix && <td>{row.ref}</td>}
                {columns.map((f) => <td key={f.name}>{fieldText(f, row, settings)}</td>)}
                {resource.lines && <td>{money(row.total, settings.currency)}</td>}
                {resource.key === "inventory" && <td className={row.quantity <= row.reorderLevel ? "low" : ""}>{row.quantity}</td>}
                <td>{row.department.name}</td>
                {resource.workflow && <td><Badge status={row.status === "COMPLETED" ? resource.lines!.label.toUpperCase() : row.status} /></td>}
                <td><Link href={`/m/${resource.key}/${row.id}`}>View</Link></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={12}>No records match.</td></tr>}
          </tbody>
        </table>
      </div>
      <nav className="row between" aria-label="Pages">
        <span className="muted">{total} records, page {page} of {pages}</span>
        <div className="row">
          {page > 1 && <Link className="button ghost" href={`?${link({ page: String(page - 1) })}`}>Previous</Link>}
          {page < pages && <Link className="button ghost" href={`?${link({ page: String(page + 1) })}`}>Next</Link>}
        </div>
      </nav>
    </>
  );
}
