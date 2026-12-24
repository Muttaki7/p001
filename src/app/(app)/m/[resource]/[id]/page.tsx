import Link from "next/link";
import { deleteAction, stepAction } from "../../../../actions/records";
import { ActionForm } from "../../../../../components/ActionForm";
import { Badge, fieldText } from "../../../../../components/display";
import { db } from "../../../../../lib/db";
import { dateTime, money } from "../../../../../lib/format";
import { canModify } from "../../../../../lib/permissions";
import { isEditable, type Row } from "../../../../../services/records";
import { allowedSteps } from "../../../../../services/workflow";
import { loadRecord } from "../load";

export default async function ViewPage({ params }: { params: Promise<{ resource: string; id: string }> }) {
  const { resource: key, id } = await params;
  const { user, resource, settings, record } = await loadRecord(key, id);
  const steps = allowedSteps(user, resource, record);
  const editable = isEditable(resource, record);
  const decider = record.decidedById ? await db.user.findUnique({ where: { id: record.decidedById }, select: { name: true } }) : null;
  const status = record.status === "COMPLETED" ? resource.lines!.label.toUpperCase() : (record.status as string);
  const stepLabel = { submit: "Submit for approval", approve: "Approve", reject: "Reject", complete: `Mark as ${resource.lines?.label.toLowerCase()}` };
  return (
    <>
      <div className="row between">
        <h1>{record.ref ?? record.name ?? record.employee?.name} {resource.workflow && <Badge status={status} />}</h1>
        <div className="row">
          <Link className="button ghost" href={`/m/${resource.key}`}>Back</Link>
          {editable && canModify(user, resource.key, "edit", record as never) && <Link className="button" href={`/m/${resource.key}/${record.id}/edit`}>Edit</Link>}
        </div>
      </div>
      <dl className="card details">
        {resource.fields.map((f) => <div key={f.name}><dt>{f.label}</dt><dd>{fieldText(f, record, settings)}</dd></div>)}
        {resource.key === "inventory" && <div><dt>In stock</dt><dd>{record.quantity}</dd></div>}
        <div><dt>Department</dt><dd>{record.department.name}</dd></div>
        <div><dt>Created by</dt><dd>{record.createdBy.name}, {dateTime(record.createdAt, settings.timeZone)}</dd></div>
        {decider && <div><dt>Decided by</dt><dd>{decider.name}, {dateTime(record.decidedAt, settings.timeZone)}</dd></div>}
        {record.decisionNote && <div><dt>Decision note</dt><dd>{record.decisionNote}</dd></div>}
      </dl>
      {resource.lines && (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>SKU</th><th>Product</th><th>Quantity</th><th>Unit price</th><th>Amount</th></tr></thead>
            <tbody>
              {(record.lines as Row[]).map((l) => (
                <tr key={l.id}><td>{l.product.sku}</td><td>{l.product.name}</td><td>{l.quantity}</td><td>{money(l.unitPrice, settings.currency)}</td><td>{money(Number(l.unitPrice) * l.quantity, settings.currency)}</td></tr>
              ))}
              <tr><td colSpan={4}><strong>Total</strong></td><td><strong>{money(record.total, settings.currency)}</strong></td></tr>
            </tbody>
          </table>
        </div>
      )}
      {steps.length > 0 && (
        <ActionForm action={stepAction.bind(null, resource.key, record.id)} className="card">
          {steps.includes("approve") && <label>Note (optional)<input name="note" maxLength={190} /></label>}
          <div className="row">
            {steps.map((s) => <button key={s} name="step" value={s} className={s === "reject" ? "danger" : ""}>{stepLabel[s]}</button>)}
          </div>
        </ActionForm>
      )}
      {editable && canModify(user, resource.key, "delete", record as never) && (
        <ActionForm action={deleteAction.bind(null, resource.key, record.id)} confirm="Delete this record?">
          <button className="danger">Delete</button>
        </ActionForm>
      )}
    </>
  );
}
