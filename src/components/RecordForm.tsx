import { saveRecordAction } from "../app/actions/records";
import { day, today } from "../lib/format";
import type { Settings } from "../lib/settings";
import { db } from "../lib/db";
import type { Field, Resource } from "../modules/types";
import type { CurrentUser } from "../services/auth-service";
import { selectableEmployees, selectableProducts, type Row } from "../services/records";
import { ActionForm } from "./ActionForm";
import { LineEditor } from "./LineEditor";

function valueOf(field: Field, record: Row | null, settings: Settings): string {
  const value = record?.[field.name];
  if (value === undefined || value === null) return field.type === "date" && !record ? today(settings.timeZone) : "";
  return field.type === "date" ? day(value as Date) : String(value);
}

function Control({ field, value, employees }: { field: Field; value: string; employees: { id: number; name: string; code: string }[] }) {
  const common = { name: field.name, id: field.name, required: field.required, defaultValue: value };
  if (field.type === "textarea") return <textarea {...common} rows={3} maxLength={190} />;
  if (field.type === "select" || field.type === "employee") {
    return (
      <select {...common}>
        <option value="">Choose</option>
        {field.type === "employee"
          ? employees.map((e) => <option key={e.id} value={e.id}>{e.code} - {e.name}</option>)
          : field.options!.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    );
  }
  const type = field.type === "date" ? "date" : field.type === "int" ? "number" : field.type === "email" ? "email" : "text";
  return <input {...common} type={type} min={field.type === "int" ? 0 : undefined} inputMode={field.type === "money" ? "decimal" : undefined} maxLength={190} />;
}

export async function RecordForm({ user, resource, record, settings }: { user: CurrentUser; resource: Resource; record: Row | null; settings: Settings }) {
  const needsDepartment = user.role === "OWNER" && !record && resource.key !== "leave";
  const [departments, employees, products] = await Promise.all([
    needsDepartment ? db.department.findMany({ orderBy: { name: "asc" } }) : [],
    resource.key === "leave" ? selectableEmployees(user) : [],
    resource.lines ? selectableProducts(user) : [],
  ]);
  return (
    <ActionForm action={saveRecordAction.bind(null, resource.key, record ? (record.id as number) : null)} className="card">
      <div className="grid">
        {needsDepartment && (
          <label>Department
            <select name="departmentId" required defaultValue="">
              <option value="">Choose</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
        )}
        {resource.fields.map((field) => (
          <label key={field.name} className={field.type === "textarea" ? "wide" : undefined}>
            {field.label}
            <Control field={field} value={valueOf(field, record, settings)} employees={employees} />
          </label>
        ))}
        {resource.lines && (
          <LineEditor
            currency={settings.currency}
            products={products.map((p) => ({ id: p.id, label: `${p.sku} - ${p.name} (${p.quantity} in stock)`, price: String(p[resource.lines!.priceFrom]) }))}
            initial={((record?.lines as Row[]) ?? []).map((l, key) => ({ key, productId: String(l.productId), quantity: String(l.quantity), unitPrice: String(l.unitPrice) }))}
          />
        )}
      </div>
      <div className="row"><button type="submit">Save</button></div>
    </ActionForm>
  );
}
