/** Pure access rules. No database or framework code here. */
export type Role = "OWNER" | "MANAGER" | "STAFF" | "AUDITOR";
export const MODULES = ["finance", "sales", "purchasing", "inventory", "hr", "leave"] as const;
export type ModuleKey = (typeof MODULES)[number];
export type Action = "view" | "create" | "edit" | "delete" | "approve" | "export";

export interface Actor {
  id: number;
  role: Role;
  departmentId: number | null;
  grants: { departmentId: number; module: string }[];
}

const STAFF_MODULES: ModuleKey[] = ["sales", "purchasing", "inventory", "leave"];
const STAFF_ACTIONS: Action[] = ["view", "create", "edit", "export"];

export function can(actor: Actor, module: ModuleKey, action: Action): boolean {
  switch (actor.role) {
    case "OWNER": return true;
    case "MANAGER": return true;
    case "AUDITOR": return action === "view" || action === "export";
    case "STAFF": return STAFF_MODULES.includes(module) && STAFF_ACTIONS.includes(action);
  }
}

/** Departments whose records the actor may read; null means all of them. */
export function readableDepartments(actor: Actor, module: ModuleKey): number[] | null {
  if (actor.role === "OWNER" || actor.role === "AUDITOR") return null;
  const granted = actor.grants.filter((g) => g.module === module).map((g) => g.departmentId);
  return actor.departmentId ? [actor.departmentId, ...granted] : granted;
}

/** Prisma `where` fragment limiting what the actor can read. */
export function readScope(actor: Actor, module: ModuleKey) {
  const departments = readableDepartments(actor, module);
  const where: { departmentId?: { in: number[] }; createdById?: number } = {};
  if (departments) where.departmentId = { in: departments };
  if (actor.role === "STAFF" && module === "leave") where.createdById = actor.id;
  return where;
}

/** Ownership check for changes. Grants never give write access. */
export function canModify(
  actor: Actor,
  module: ModuleKey,
  action: Action,
  record: { departmentId: number; createdById: number },
): boolean {
  if (!can(actor, module, action) || actor.role === "AUDITOR") return false;
  if (actor.role === "OWNER") return true;
  if (record.departmentId !== actor.departmentId) return false;
  return actor.role === "MANAGER" || record.createdById === actor.id;
}
