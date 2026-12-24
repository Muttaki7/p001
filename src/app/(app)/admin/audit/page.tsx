import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "../../../../lib/db";
import { dateTime } from "../../../../lib/format";
import { requireUser } from "../../../../lib/session";
import { getSettings } from "../../../../lib/settings";

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const user = await requireUser();
  if (user.role !== "OWNER" && user.role !== "AUDITOR") notFound();
  const { q = "", page: raw } = await searchParams;
  const page = Math.max(1, Math.floor(Number(raw)) || 1);
  const where = q ? { OR: [{ userName: { contains: q } }, { action: { contains: q } }, { entity: { contains: q } }] } : {};
  const [rows, total, { timeZone }] = await Promise.all([
    db.auditLog.findMany({ where, orderBy: { id: "desc" }, skip: (page - 1) * 20, take: 20 }),
    db.auditLog.count({ where }),
    getSettings(),
  ]);
  const href = (p: number) => `?${new URLSearchParams({ q, page: String(p) })}`;
  return (
    <>
      <h1>Audit log</h1>
      <form className="card filters"><input name="q" placeholder="User, action or record type" aria-label="Search" defaultValue={q} /><button>Search</button></form>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Record</th><th>Detail</th></tr></thead>
          <tbody>
            {rows.map((r) => <tr key={r.id}><td>{dateTime(r.createdAt, timeZone)}</td><td>{r.userName}</td><td>{r.action}</td><td>{r.entity} {r.entityId}</td><td>{r.detail ?? ""}</td></tr>)}
          </tbody>
        </table>
      </div>
      <div className="row between">
        <span className="muted">{total} entries</span>
        <div className="row">
          {page > 1 && <Link className="button ghost" href={href(page - 1)}>Previous</Link>}
          {page * 20 < total && <Link className="button ghost" href={href(page + 1)}>Next</Link>}
        </div>
      </div>
    </>
  );
}
