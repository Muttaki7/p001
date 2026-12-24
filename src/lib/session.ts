import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { userForToken } from "../services/auth-service";

export const SESSION_COOKIE = "erp_session";
export const PENDING_COOKIE = "erp_pending";

export async function setCookie(name: string, value: string, maxAgeSeconds: number) {
  (await cookies()).set(name, value, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: maxAgeSeconds,
    secure: (process.env.APP_URL ?? "").startsWith("https://"),
  });
}

export async function currentUser() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? userForToken(token) : null;
}

/** Every protected page and action goes through this. */
export async function requireUser() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}
