/** Owner-only user, grant and settings management, plus self-service account changes. */
import { z } from "zod";
import { db } from "../lib/db";
import { audit } from "../lib/audit";
import { AppError, forbidden } from "../lib/errors";
import { hashSecret, verifySecret } from "../lib/password";
import { MODULES } from "../lib/permissions";
import type { CurrentUser } from "./auth-service";
import { check, passwordRule as password, pinRule as pin, type Input } from "./validation";
import { isDemoAdmin } from "../lib/demo";

const phone = z.string().regex(/^\+?\d{8,15}$/, "Enter the phone number with digits only, e.g. +8801XXXXXXXXX.");

const ownerOnly = (user: CurrentUser) => { if (user.role !== "OWNER") throw forbidden(); };

export async function saveUser(actor: CurrentUser, id: number | null, input: Input) {
  ownerOnly(actor);
  const role = check(z.enum(["OWNER", "MANAGER", "STAFF", "AUDITOR"]), input.role);
  const mfaMethod = check(z.enum(["PIN", "SMS"]), input.mfaMethod);
  const departmentId = Number(input.departmentId) || null;
  if ((role === "MANAGER" || role === "STAFF") && !departmentId) throw new AppError("This role needs a department.");
  const data: Record<string, unknown> = {
    name: check(z.string().min(2, "Enter a name.").max(100), input.name?.trim()),
    email: check(z.email("Enter a valid email."), input.email?.trim().toLowerCase()),
    phone: input.phone?.trim() ? check(phone, input.phone.trim()) : null,
    role, mfaMethod, departmentId, active: input.active === "on",
  };
  if (mfaMethod === "SMS" && !data.phone) throw new AppError("SMS codes need a phone number.");
  if (id && isDemoAdmin((await db.user.findUnique({ where: { id } }))?.email ?? "")) throw new AppError("The demo administrator cannot be changed.");
  data.pendingApproval = false;
  if (id === actor.id && (!data.active || role !== "OWNER")) throw new AppError("You cannot remove your own owner access.");
  if (!id || input.password) data.passwordHash = await hashSecret(check(password, input.password));
  if (!id || input.pin) data.pinHash = await hashSecret(check(pin, input.pin));
  try {
    const user = id
      ? await db.user.update({ where: { id }, data: { ...data, failedAttempts: 0, lockedUntil: null } })
      : await db.user.create({ data: data as never });
    // Any change to an account signs that person out.
    if (id && id !== actor.id) await db.session.deleteMany({ where: { userId: id } });
    await audit(actor, id ? "UPDATE" : "CREATE", "User", user.id, `${user.email} ${role}`);
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") throw new AppError("That email is already in use.");
    throw e;
  }
}

export async function saveGrant(actor: CurrentUser, input: Input) {
  ownerOnly(actor);
  const data = {
    userId: Number(input.userId), departmentId: Number(input.departmentId),
    module: check(z.enum(MODULES), input.module),
  };
  if (!data.userId || !data.departmentId) throw new AppError("Choose a user and a department.");
  await db.grant.upsert({ where: { userId_departmentId_module: data }, create: data, update: {} });
  await audit(actor, "GRANT", "User", data.userId, `${data.module} of department ${data.departmentId}`);
}

export async function removeGrant(actor: CurrentUser, id: number) {
  ownerOnly(actor);
  const grant = await db.grant.findUnique({ where: { id } });
  if (!grant) return;
  await db.grant.deleteMany({ where: { id } });
  await audit(actor, "REVOKE", "User", grant.userId, `${grant.module} of department ${grant.departmentId}`);
}

export async function addDepartment(actor: CurrentUser, name: string) {
  ownerOnly(actor);
  const clean = check(z.string().min(2, "Enter a department name.").max(100), name.trim());
  if (await db.department.findUnique({ where: { name: clean } })) throw new AppError("That department already exists.");
  const row = await db.department.create({ data: { name: clean } });
  await audit(actor, "CREATE", "Department", row.id, clean);
}

export async function saveSettings(actor: CurrentUser, input: Input) {
  ownerOnly(actor);
  const values = {
    companyName: check(z.string().min(2, "Enter a company name.").max(100), input.companyName?.trim()),
    currency: check(z.string().regex(/^[A-Z]{3}$/, "Currency must be a 3-letter code such as BDT."), input.currency?.trim().toUpperCase()),
    timeZone: check(z.string().refine((tz) => Intl.supportedValuesOf("timeZone").includes(tz) || tz === "UTC", "Unknown time zone."), input.timeZone?.trim()),
  };
  for (const [key, value] of Object.entries(values)) {
    await db.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
  }
  await audit(actor, "UPDATE", "Settings", "-", `${values.currency} ${values.timeZone}`);
}

export async function updateAccount(actor: CurrentUser, input: Input) {
  const user = await db.user.findUniqueOrThrow({ where: { id: actor.id } });
  if (isDemoAdmin(user.email)) throw new AppError("The demo administrator cannot be changed.");
  if (!(await verifySecret(input.currentPassword ?? "", user.passwordHash))) throw new AppError("Current password is wrong.");
  const mfaMethod = check(z.enum(["PIN", "SMS"]), input.mfaMethod);
  const data: Record<string, unknown> = { mfaMethod, phone: input.phone?.trim() ? check(phone, input.phone.trim()) : null };
  if (mfaMethod === "SMS" && !data.phone) throw new AppError("SMS codes need a phone number.");
  if (input.newPassword) data.passwordHash = await hashSecret(check(password, input.newPassword));
  if (input.newPin) data.pinHash = await hashSecret(check(pin, input.newPin));
  await db.user.update({ where: { id: actor.id }, data });
  await audit(actor, "UPDATE", "Account", actor.id);
}
