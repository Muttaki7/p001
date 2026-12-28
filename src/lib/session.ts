import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { demoMode } from "./demo";
import { userForToken } from "../services/auth-service";

export const SESSION_COOKIE = "erp_session";
export const PENDING_COOKIE = "erp_pending";

export async function setCookie(name: string, value: string, maxAgeSeconds: number) {
  const secure = (process.env.APP_URL ?? "").startsWith("https://");
  // A demo shown in a frame on another site needs cross-site (partitioned) cookies.
  const framed = demoMode() && secure;
  (await cookies()).set(name, value, {
    httpOnly: true, sameSite: framed ? "none" : "lax", path: "/", maxAge: maxAgeSeconds, secure, partitioned: framed,
  });
}

export const clearCookie = (name: string) => setCookie(name, "", 0);

export async function currentUser() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? userForToken(token) : null;
}

/** Every protected page and action goes through this. */
export async function requireUser() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/first-login");
  return user;
}
