/** Read, create, update and delete for every module, with role and ownership checks. */
import { db } from "../lib/db";
import { audit } from "../lib/audit";
import { AppError, forbidden, notFoundError } from "../lib/errors";
import { can, canModify, readScope } from "../lib/permissions";
import type { Resource } from "../modules/types";
import type { CurrentUser } from "./auth-service";
import { lineTotal, parseLines, parseRecord, type Input } from "./validation";

export const PAGE_SIZE = 10;
export type Row = Record<string, any>;
export type LineInput = { productId: string; quantity: string; unitPrice: string }[];

/** The models share a delegate shape; this is the one place we give up its exact type. */
export const delegate = (resource: Resource, client: any = db) => client[resource.model];

const include = (resource: Resource) => ({
  department: true,
  createdBy: { select: { name: true } },
  ...(resource.lines && { lines: { include: { product: { select: { sku: true, name: true } } } } }),
  ...(resource.key === "leave" && { employee: true }),
});

export interface Query { q?: string; status?: string; department?: string; from?: string; to?: string; page?: string; [key: string]: string | undefined }

function whereFor(user: CurrentUser, resource: Resource, query: Query) {
  const and: Row[] = [readScope(user, resource.key)];
  const q = query.q?.trim();
  if (q) {
    const fields = resource.fields.filter((f) => f.search).map((f) => f.name);
    if (resource.refPrefix) fields.push("ref");
    const or: Row[] = fields.map((f) => ({ [f]: { contains: q } }));
    if (resource.key === "leave") or.push({ employee: { name: { contains: q } } });
    and.push({ OR: or });
  }
  if (resource.workflow && ["DRAFT", "PENDING", "APPROVED", "REJECTED", "COMPLETED"].includes(query.status ?? "")) and.push({ status: query.status });
  if (Number(query.department) > 0) and.push({ departmentId: Number(query.department) });
  for (const f of resource.fields) {
    if (f.filter && f.options?.includes(query[f.name] ?? "")) and.push({ [f.name]: query[f.name] });
  }
  if (resource.dateField) {
    const range: Row = {};
    for (const [param, op] of [["from", "gte"], ["to", "lte"]] as const) {
      const date = new Date(query[param] ?? "");
      if (!Number.isNaN(date.getTime())) range[op] = date;
    }
    if (Object.keys(range).length) and.push({ [resource.dateField]: range });
  }
  return { AND: and };
}

export async function listRecords(user: CurrentUser, resource: Resource, query: Query, all = false) {
  if (!can(user, resource.key, all ? "export" : "view")) throw forbidden();
  const where = whereFor(user, resource, query);
  const page = Math.max(1, Math.floor(Number(query.page)) || 1);
  const [rows, total] = await Promise.all([
    delegate(resource).findMany({
      where, include: include(resource), orderBy: { id: "desc" },
      ...(all ? { take: 10_000 } : { skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    }) as Promise<Row[]>,
    delegate(resource).count({ where }) as Promise<number>,
  ]);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function getRecord(user: CurrentUser, resource: Resource, id: number): Promise<Row> {
  if (!can(user, resource.key, "view") || !Number.isInteger(id)) throw notFoundError();
  const row = await delegate(resource).findFirst({
    where: { AND: [{ id }, readScope(user, resource.key)] }, include: include(resource),
  });
  if (!row) throw notFoundError();
  return row;
}

export const isEditable = (resource: Resource, row: Row) =>
  !resource.workflow || row.status === "DRAFT" || row.status === "REJECTED";

/** Products the actor may put on an order. */
export const selectableProducts = (user: CurrentUser) =>
  db.product.findMany({
    where: readScope(user, "inventory"), orderBy: { name: "asc" },
    select: { id: true, sku: true, name: true, unitPrice: true, unitCost: true, quantity: true },
  });

export const selectableEmployees = (user: CurrentUser, departmentId?: number) =>
  db.employee.findMany({
    where: {
      employment: "ACTIVE",
      departmentId: departmentId ?? (user.role === "OWNER" ? undefined : (user.departmentId ?? -1)),
    },
    orderBy: { name: "asc" }, select: { id: true, name: true, code: true, departmentId: true },
  });

async function orderData(user: CurrentUser, raw: LineInput) {
  const lines = parseLines(raw);
  const allowed = new Set((await selectableProducts(user)).map((p) => p.id));
  if (lines.some((l) => !allowed.has(l.productId))) throw new AppError("One of the products is not available to you.");
  return { lines, total: lineTotal(lines) };
}

async function departmentFor(user: CurrentUser, resource: Resource, input: Input, values: Row) {
  if (resource.key === "leave") {
    const employee = (await selectableEmployees(user)).find((e) => e.id === values.employeeId);
    if (!employee) throw new AppError("Choose an employee from your department.");
    return employee.departmentId;
  }
  if (user.role !== "OWNER") {
    if (!user.departmentId) throw new AppError("Your account has no department.");
    return user.departmentId;
  }
  const id = Number(input.departmentId);
  if (!(await db.department.findUnique({ where: { id: id || -1 } }))) throw new AppError("Choose a department.");
  return id;
}

function duplicate(error: unknown): never {
  if ((error as { code?: string }).code === "P2002") throw new AppError("That code is already in use.");
  throw error;
}

export async function createRecord(user: CurrentUser, resource: Resource, input: Input, rawLines: LineInput = []) {
  if (!can(user, resource.key, "create")) throw forbidden();
  const values = parseRecord(resource, input);
  const departmentId = await departmentFor(user, resource, input, values);
  if (!canModify(user, resource.key, "create", { departmentId, createdById: user.id })) throw forbidden();
  const order = resource.lines ? await orderData(user, rawLines) : null;
  const data: Row = { ...values, departmentId, createdById: user.id };
  if (order) Object.assign(data, { total: order.total, lines: { create: order.lines } });
  // The reference is derived from the new id, so it is filled in within the same transaction.
  if (resource.refPrefix) data.ref = `NEW-${crypto.randomUUID()}`;
  return db.$transaction(async (tx) => {
    const row: Row = await delegate(resource, tx).create({ data }).catch(duplicate);
    if (resource.refPrefix) {
      await delegate(resource, tx).update({ where: { id: row.id }, data: { ref: `${resource.refPrefix}-${String(row.id).padStart(5, "0")}` } });
    }
    await audit(user, "CREATE", resource.singular, row.id, undefined, tx);
    return row.id as number;
  });
}

export async function updateRecord(user: CurrentUser, resource: Resource, id: number, input: Input, rawLines: LineInput = []) {
  const existing = await getRecord(user, resource, id);
  if (!canModify(user, resource.key, "edit", existing as any)) throw forbidden();
  if (!isEditable(resource, existing)) throw new AppError("This record can no longer be edited.");
  const values = parseRecord(resource, input);
  if (resource.key === "leave" && (await departmentFor(user, resource, input, values)) !== existing.departmentId) {
    throw new AppError("The employee must be in the same department.");
  }
  const order = resource.lines ? await orderData(user, rawLines) : null;
  const data: Row = { ...values };
  if (order) Object.assign(data, { total: order.total, lines: { deleteMany: {}, create: order.lines } });
  await db.$transaction(async (tx) => {
    // Re-check the status inside the transaction so an approved record cannot be overwritten.
    if (resource.workflow) {
      const locked = await delegate(resource, tx).updateMany({ where: { id, status: existing.status }, data: { status: "DRAFT", decidedById: null, decidedAt: null, decisionNote: null } });
      if (!locked.count) throw new AppError("The record changed. Reload and try again.");
    }
    await delegate(resource, tx).update({ where: { id }, data }).catch(duplicate);
    await audit(user, "UPDATE", resource.singular, id, undefined, tx);
  });
}

export async function deleteRecord(user: CurrentUser, resource: Resource, id: number) {
  const existing = await getRecord(user, resource, id);
  if (!canModify(user, resource.key, "delete", existing as any)) throw forbidden();
  if (!isEditable(resource, existing)) throw new AppError("Only draft or rejected records can be deleted.");
  await db.$transaction(async (tx) => {
    const where: Row = { id, departmentId: existing.departmentId };
    if (resource.workflow) where.status = existing.status;
    const result = await delegate(resource, tx).deleteMany({ where }).catch((e: { code?: string }) => {
      if (e.code === "P2003") throw new AppError("This record is used elsewhere and cannot be deleted.");
      throw e;
    });
    if (!result.count) throw new AppError("The record changed. Reload and try again.");
    await audit(user, "DELETE", resource.singular, id, existing.ref ?? existing.code ?? existing.sku, tx);
  });
}
