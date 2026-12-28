import { db } from "../lib/db";
import { audit } from "../lib/audit";
import { AppError } from "../lib/errors";
import { hashSecret, newOtp, newToken, sha256, verifySecret } from "../lib/password";
import { sendSms } from "../lib/sms";
import { demoMode, isDemoAdmin } from "../lib/demo";

const MAX_ATTEMPTS = 5;
const LOCK_MS = 15 * 60_000;
const OTP_MS = 5 * 60_000;
const RESEND_MS = 30_000;
const PENDING_MS = 10 * 60_000;
export const SESSION_MS = 8 * 3_600_000;
const BAD_LOGIN = "Wrong email or password, or the account is locked.";

let dummyHash: Promise<string> | undefined;

async function recordFailure(userId: number) {
  const user = await db.user.update({ where: { id: userId }, data: { failedAttempts: { increment: 1 } } });
  if (isDemoAdmin(user.email)) return;
  if (user.failedAttempts >= MAX_ATTEMPTS) {
    await db.user.update({ where: { id: userId }, data: { failedAttempts: 0, lockedUntil: new Date(Date.now() + LOCK_MS) } });
    await db.session.deleteMany({ where: { userId } });
    await audit(user, "LOCKED", "User", userId);
  }
}

/** Step 1: password. Returns a token for a session that still needs the second factor. */
export async function startLogin(email: string, password: string) {
  const user = await db.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  dummyHash ??= hashSecret("timing-equaliser");
  const ok = await verifySecret(password, user?.passwordHash ?? (await dummyHash));
  if (!user || (user.lockedUntil && user.lockedUntil > new Date())) throw new AppError(BAD_LOGIN);
  if (!ok) {
    await recordFailure(user.id);
    throw new AppError(BAD_LOGIN);
  }
  // Said only to someone who knows the password.
  if (user.pendingApproval) throw new AppError("Your account is waiting for an administrator to approve it.");
  if (!user.active) throw new AppError(BAD_LOGIN);
  const token = newToken();
  await db.session.deleteMany({ where: { userId: user.id, expiresAt: { lt: new Date() } } });
  await db.session.create({ data: { id: sha256(token), userId: user.id, expiresAt: new Date(Date.now() + PENDING_MS) } });
  if (user.mfaMethod === "SMS") await sendOtp(token);
  return token;
}

async function pendingSession(token: string) {
  const session = await db.session.findUnique({ where: { id: sha256(token) }, include: { user: true } });
  if (!session || session.mfaPassed || session.expiresAt < new Date() || !session.user.active) {
    throw new AppError("Your sign-in expired. Please start again.");
  }
  return session;
}

export async function mfaMethodFor(token: string) {
  return (await pendingSession(token)).user.mfaMethod;
}

export async function sendOtp(token: string) {
  const session = await pendingSession(token);
  const { user } = session;
  if (user.mfaMethod !== "SMS" || !user.phone) throw new AppError("SMS codes are not set up for this account.");
  // Signing in again must not get around the cooldown.
  const recent = await db.session.count({ where: { userId: user.id, otpSentAt: { gt: new Date(Date.now() - RESEND_MS) } } });
  if (recent) throw new AppError("Please wait 30 seconds before asking for another code.");
  const code = newOtp();
  await db.session.update({
    where: { id: session.id },
    data: { otpHash: sha256(code), otpExpiresAt: new Date(Date.now() + OTP_MS), otpSentAt: new Date() },
  });
  await sendSms(user.phone, `Your sign-in code is ${code}. It expires in 5 minutes.`);
}

/** Step 2: PIN or SMS code. Returns a new, fully signed-in token. */
export async function completeLogin(pendingToken: string, code: string) {
  const session = await pendingSession(pendingToken);
  const { user } = session;
  if (user.lockedUntil && user.lockedUntil > new Date()) throw new AppError(BAD_LOGIN);
  const ok = user.mfaMethod === "PIN"
    ? await verifySecret(code, user.pinHash)
    : !!session.otpHash && !!session.otpExpiresAt && session.otpExpiresAt > new Date() && sha256(code) === session.otpHash;
  if (!ok) {
    await recordFailure(user.id);
    throw new AppError("That code is not correct.");
  }
  const token = newToken();
  await db.$transaction([
    db.session.delete({ where: { id: session.id } }),
    db.session.create({ data: { id: sha256(token), userId: user.id, mfaPassed: true, expiresAt: new Date(Date.now() + SESSION_MS) } }),
    db.user.update({ where: { id: user.id }, data: { failedAttempts: 0, lockedUntil: null } }),
  ]);
  await audit(user, "LOGIN", "User", user.id);
  return token;
}

export async function userForToken(token: string) {
  const session = await db.session.findUnique({
    where: { id: sha256(token) },
    include: { user: { include: { grant_user: true } } },
  });
  if (!session || !session.mfaPassed || session.expiresAt < new Date() || !session.user.active) return null;
  const { id, name, email, role, departmentId, mfaMethod, phone, grant_user } = session.user;
  const mustChangePassword = session.user.mustChangePassword && !demoMode();
  return { id, name, email, role, departmentId, mfaMethod, phone, mustChangePassword, grants: grant_user };
}

export const endSession = (token: string) => db.session.deleteMany({ where: { id: sha256(token) } });
export type CurrentUser = NonNullable<Awaited<ReturnType<typeof userForToken>>>;
