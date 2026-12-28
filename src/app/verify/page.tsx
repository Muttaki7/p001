import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { resendAction, verifyAction } from "../actions/auth";
import { Scene } from "../../components/Scene";
import { ActionForm } from "../../components/ActionForm";
import { demoMode, INITIAL_ADMIN } from "../../lib/demo";
import { PENDING_COOKIE } from "../../lib/session";
import { mfaMethodFor } from "../../services/auth-service";

export default async function VerifyPage() {
  const token = (await cookies()).get(PENDING_COOKIE)?.value;
  const method = token ? await mfaMethodFor(token).catch(() => null) : null;
  if (!method) redirect("/login");
  const sms = method === "SMS";
  return (
    <main className="auth">
      <Scene />
      <ActionForm action={verifyAction} className="card">
        <h1>{sms ? "Enter your SMS code" : "Enter your PIN"}</h1>
        {demoMode() && !sms && <p className="muted">Demo PIN: {INITIAL_ADMIN.pin}</p>}
        <label>{sms ? "6-digit code" : "6-digit PIN"}
          <input name="code" type="password" inputMode="numeric" pattern="\d{6}" maxLength={6} required autoFocus autoComplete={sms ? "one-time-code" : "off"} />
        </label>
        <button type="submit">Verify</button>
        <Link href="/login">Start again</Link>
      </ActionForm>
      {sms && <ActionForm action={resendAction}><button className="ghost">Send a new code</button></ActionForm>}
    </main>
  );
}
