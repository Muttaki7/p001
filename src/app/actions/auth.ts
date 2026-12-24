"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PENDING_COOKIE, SESSION_COOKIE, setCookie } from "../../lib/session";
import { completeLogin, endSession, SESSION_MS, sendOtp, startLogin } from "../../services/auth-service";
import { attempt, type State } from "./result";

export async function loginAction(_: State, form: FormData): Promise<State> {
  const state = await attempt(async () => {
    const token = await startLogin(String(form.get("email") ?? ""), String(form.get("password") ?? ""));
    await setCookie(PENDING_COOKIE, token, 600);
  });
  if (state.error) return state;
  redirect("/verify");
}

export async function verifyAction(_: State, form: FormData): Promise<State> {
  const jar = await cookies();
  const state = await attempt(async () => {
    const token = await completeLogin(jar.get(PENDING_COOKIE)?.value ?? "", String(form.get("code") ?? "").trim());
    await setCookie(SESSION_COOKIE, token, SESSION_MS / 1000);
    jar.delete(PENDING_COOKIE);
  });
  if (state.error) return state;
  redirect("/");
}

export async function resendAction(): Promise<State> {
  const token = (await cookies()).get(PENDING_COOKIE)?.value ?? "";
  return attempt(() => sendOtp(token), "A new code was sent.");
}

export async function logoutAction() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await endSession(token);
  jar.delete(SESSION_COOKIE);
  redirect("/login");
}
