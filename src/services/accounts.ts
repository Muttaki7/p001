/** Self-registration and the forced first password change. */
import { z } from "zod";
import { db } from "../lib/db";
import { audit } from "../lib/audit";
import { INITIAL_ADMIN } from "../lib/demo";
import { AppError } from "../lib/errors";
import { hashSecret } from "../lib/password";
import type { CurrentUser } from "./auth-service";
import { check, passwordRule, pinRule, type Input } from "./validation";

const MAX_WAITING = 50;

/**
 * Anyone may ask for an account. It stays inactive, with no department, until an
 * Owner approves it, so registering never gives access to company data.
 */
export async function registerAccount(input: Input) {
  const name = check(z.string().min(2, "Enter your name.").max(100), input.name?.trim());
  const email = check(z.email("Enter a valid email."), input.email?.trim().toLowerCase());
  const password = check(passwordRule, input.password);
  if (password !== input.confirmPassword) throw new AppError("The two passwords do not match.");
  const pin = check(pinRule, input.pin);
  if ((await db.user.count({ where: { pendingApproval: true } })) >= MAX_WAITING) {
    throw new AppError("Too many accounts are waiting for approval. Ask your administrator.");
  }
  const [passwordHash, pinHash] = await Promise.all([hashSecret(password), hashSecret(pin)]);
  try {
    const user = await db.user.create({
      data: { name, email, passwordHash, pinHash, role: "STAFF", active: false, pendingApproval: true },
    });
    await audit(user, "REGISTER", "User", user.id, email);
  } catch (e) {
    // An existing email gets the same answer, so the form does not reveal who has an account.
    if ((e as { code?: string }).code !== "P2002") throw e;
  }
}

export async function completeFirstLogin(actor: CurrentUser, input: Input) {
  const password = check(passwordRule, input.password);
  const pin = check(pinRule, input.pin);
  if (password !== input.confirmPassword) throw new AppError("The two passwords do not match.");
  if (password === INITIAL_ADMIN.password || pin === INITIAL_ADMIN.pin) {
    throw new AppError("Choose values that differ from the initial ones.");
  }
  await db.user.update({
    where: { id: actor.id },
    data: { passwordHash: await hashSecret(password), pinHash: await hashSecret(pin), mustChangePassword: false },
  });
  await audit(actor, "UPDATE", "Account", actor.id, "Initial sign-in values replaced");
}
