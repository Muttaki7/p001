import { db } from "./db";

type Client = Pick<typeof db, "auditLog">;

export function audit(
  actor: { id: number; name: string } | null,
  action: string,
  entity: string,
  entityId: string | number,
  detail?: string,
  client: Client = db,
) {
  return client.auditLog.create({
    data: { userId: actor?.id, userName: actor?.name ?? "anonymous", action, entity, entityId: String(entityId), detail },
  });
}
