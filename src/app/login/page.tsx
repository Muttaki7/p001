import Link from "next/link";
import { redirect } from "next/navigation";
import { loginAction } from "../actions/auth";
import { Scene } from "../../components/Scene";
import { ActionForm } from "../../components/ActionForm";
import { currentUser } from "../../lib/session";
import { demoMode, INITIAL_ADMIN } from "../../lib/demo";

export default async function LoginPage() {
  if (await currentUser()) redirect("/");
  return (
    <main className="auth">
      <Scene />
      <ActionForm action={loginAction} className="card">
        <img src="/icon-192.png" alt="" width={56} height={56} />
        <h1>Sign in to ERP</h1>
        {demoMode() && (
          <p className="alert ok">Demo login: <b>{INITIAL_ADMIN.email}</b><br />Password: <b>{INITIAL_ADMIN.password}</b> · PIN: <b>{INITIAL_ADMIN.pin}</b></p>
        )}
        <label>Email<input name="email" type="email" required autoComplete="username" /></label>
        <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
        <button type="submit">Continue</button>
        <p className="muted">Step 1 of 2. A PIN or SMS code follows.</p>
        <Link href="/register">Create an account</Link>
      </ActionForm>
    </main>
  );
}
