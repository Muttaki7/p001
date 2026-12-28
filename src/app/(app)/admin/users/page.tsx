import Link from "next/link";
import { notFound } from "next/navigation";
import { departmentAction, grantAction, revokeAction, saveUserAction } from "../../../actions/admin";
import { ActionForm } from "../../../../components/ActionForm";
import { db } from "../../../../lib/db";
import { MODULES } from "../../../../lib/permissions";
import { requireUser } from "../../../../lib/session";

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  if ((await requireUser()).role !== "OWNER") notFound();
  const editId = Number((await searchParams).edit) || null;
  const [users, departments, grants] = await Promise.all([
    db.user.findMany({ include: { department: true }, orderBy: { id: "asc" } }),
    db.department.findMany({ orderBy: { name: "asc" } }),
    db.grant.findMany({ include: { user: true, department: true }, orderBy: { id: "asc" } }),
  ]);
  const edit = users.find((u) => u.id === editId);
  const departmentOptions = departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>);
  return (
    <>
      <h1>Users and access</h1>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Department</th><th>2FA</th><th>Active</th><th /></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{u.department?.name ?? "-"}</td><td>{u.mfaMethod}</td><td>{u.pendingApproval ? "Waiting for approval" : u.active ? "Yes" : "No"}</td><td><Link href={`?edit=${u.id}`}>Edit</Link></td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2>{edit ? `Edit ${edit.name}` : "New user"}</h2>
      <ActionForm key={edit?.id ?? "new"} action={saveUserAction.bind(null, edit?.id ?? null)} className="card">
        <div className="grid">
          <label>Name<input name="name" required defaultValue={edit?.name} /></label>
          <label>Email<input name="email" type="email" required defaultValue={edit?.email} /></label>
          <label>Role<select name="role" defaultValue={edit?.role ?? "STAFF"}>{["OWNER", "MANAGER", "STAFF", "AUDITOR"].map((r) => <option key={r}>{r}</option>)}</select></label>
          <label>Department<select name="departmentId" defaultValue={edit?.departmentId ?? ""}><option value="">None</option>{departmentOptions}</select></label>
          <label>Second step<select name="mfaMethod" defaultValue={edit?.mfaMethod ?? "PIN"}><option value="PIN">PIN</option><option value="SMS">SMS code</option></select></label>
          <label>Phone<input name="phone" defaultValue={edit?.phone ?? ""} /></label>
          <label>Password {edit && "(blank keeps it)"}<input name="password" type="password" autoComplete="new-password" required={!edit} /></label>
          <label>PIN {edit && "(blank keeps it)"}<input name="pin" type="password" inputMode="numeric" maxLength={6} autoComplete="off" required={!edit} /></label>
          <label className="check"><input name="active" type="checkbox" defaultChecked={!edit || edit.active || edit.pendingApproval} /> Active</label>
        </div>
        <div className="row"><button>Save user</button>{edit && <Link href="/admin/users">Cancel</Link>}</div>
      </ActionForm>
      <h2>Read access to other departments</h2>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>User</th><th>Module</th><th>Department</th><th /></tr></thead>
          <tbody>
            {grants.map((g) => (
              <tr key={g.id}><td>{g.user.name}</td><td>{g.module}</td><td>{g.department.name}</td><td><form action={revokeAction.bind(null, g.id)}><button className="ghost">Revoke</button></form></td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <ActionForm action={grantAction} className="card">
        <div className="grid">
          <label>User<select name="userId" required>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
          <label>Module<select name="module">{MODULES.map((m) => <option key={m}>{m}</option>)}</select></label>
          <label>Department<select name="departmentId">{departmentOptions}</select></label>
        </div>
        <button>Grant access</button>
      </ActionForm>
      <ActionForm action={departmentAction} className="card">
        <label>New department<input name="name" required /></label>
        <button>Add department</button>
      </ActionForm>
    </>
  );
}
