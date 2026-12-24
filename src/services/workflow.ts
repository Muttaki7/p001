/** Submit, approve, reject and complete (deliver / receive). */
import { db } from "../lib/db";
import { audit } from "../lib/audit";
import { AppError, forbidden } from "../lib/errors";
import { canModify } from "../lib/permissions";
import type { Resource } from "../modules/types";
import type { CurrentUser } from "./auth-service";
import { delegate, getRecord, type Row } from "./records";

export type Step = "submit" | "approve" | "reject" | "complete";

export function allowedSteps(user: CurrentUser, resource: Resource, row: Row): Step[] {
  if (!resource.workflow) return [];
  const record = row as { departmentId: number; createdById: number };
  if (row.status === "DRAFT" || row.status === "REJECTED") {
    return canModify(user, resource.key, "edit", record) ? ["submit"] : [];
  }
  if (!canModify(user, resource.key, "approve", record)) return [];
  // Managers cannot decide on their own entries.
  if (row.status === "PENDING") return user.role === "OWNER" || row.createdById !== user.id ? ["approve", "reject"] : [];
  return row.status === "APPROVED" && resource.lines ? ["complete"] : [];
}

const NEXT = { submit: "PENDING", approve: "APPROVED", reject: "REJECTED", complete: "COMPLETED" } as const;

export async function runStep(user: CurrentUser, resource: Resource, id: number, step: Step, note = "") {
  const row = await getRecord(user, resource, id);
  if (!allowedSteps(user, resource, row).includes(step)) throw forbidden();
  await db.$transaction(async (tx) => {
    const data: Row = { status: NEXT[step] };
    if (step === "approve" || step === "reject") {
      Object.assign(data, { decidedById: user.id, decidedAt: new Date(), decisionNote: note.trim().slice(0, 190) || null });
    }
    // The status condition makes a double click or a race a no-op.
    const changed = await delegate(resource, tx).updateMany({ where: { id, status: row.status }, data });
    if (!changed.count) throw new AppError("The record changed. Reload and try again.");
    if (step === "complete") await complete(tx, user, resource, row);
    await audit(user, step.toUpperCase(), resource.singular, id, note.trim().slice(0, 190) || undefined, tx);
  });
}

/** Moves stock and books the money for a delivered or received order. */
async function complete(tx: any, user: CurrentUser, resource: Resource, order: Row) {
  const { stockSign, entryType } = resource.lines!;
  for (const line of order.lines as Row[]) {
    const changed = await tx.product.updateMany({
      where: { id: line.productId, ...(stockSign < 0 && { quantity: { gte: line.quantity } }) },
      data: { quantity: { increment: stockSign * line.quantity } },
    });
    if (!changed.count) throw new AppError(`Not enough stock for ${line.product.name}.`);
    await tx.stockMovement.create({ data: { productId: line.productId, delta: stockSign * line.quantity, ref: order.ref, userId: user.id } });
  }
  await tx.financeEntry.create({
    data: {
      ref: `AUTO-${order.ref}`, date: new Date(new Date().toISOString().slice(0, 10)), type: entryType,
      category: entryType === "INCOME" ? "Sales" : "Purchases", description: `${resource.singular} ${order.ref}`,
      amount: order.total, departmentId: order.departmentId, createdById: user.id,
      status: "APPROVED", decidedById: user.id, decidedAt: new Date(),
    },
  });
}
