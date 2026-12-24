import { notFound } from "next/navigation";
import { AppError } from "../../../../lib/errors";
import { getSettings } from "../../../../lib/settings";
import { requireUser } from "../../../../lib/session";
import { can } from "../../../../lib/permissions";
import { resourceFor } from "../../../../modules";
import { getRecord } from "../../../../services/records";

export async function loadModule(key: string) {
  const user = await requireUser();
  const resource = resourceFor(key);
  if (!resource || !can(user, resource.key, "view")) notFound();
  return { user, resource, settings: await getSettings() };
}

export async function loadRecord(key: string, id: string) {
  const context = await loadModule(key);
  try {
    return { ...context, record: await getRecord(context.user, context.resource, Number(id)) };
  } catch (e) {
    if (e instanceof AppError) notFound();
    throw e;
  }
}
