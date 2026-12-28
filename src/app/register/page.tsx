import Link from "next/link";
import { redirect } from "next/navigation";
import { registerAction } from "../actions/auth";
import { ActionForm } from "../../components/ActionForm";
import { Scene } from "../../components/Scene";
import { currentUser } from "../../lib/session";

export default async function RegisterPage() {
  if (await currentUser()) redirect("/");
  return (
    <main className="auth">
      <Scene />
      <ActionForm action={registerAction} className="card">
        <h1>Create an account</h1>
        <label>Full name<input name="name" required autoComplete="name" /></label>
        <label>Email<input name="email" type="email" required autoComplete="username" /></label>
        <label>Password (10+ characters)<input name="password" type="password" minLength={10} required autoComplete="new-password" /></label>
        <label>Confirm password<input name="confirmPassword" type="password" required autoComplete="new-password" /></label>
        <label>6-digit PIN<input name="pin" type="password" inputMode="numeric" pattern="\d{6}" maxLength={6} required autoComplete="off" /></label>
        <button type="submit">Create account</button>
        <p className="muted">An administrator approves new accounts.</p>
        <Link href="/login">Back to sign in</Link>
      </ActionForm>
    </main>
  );
}
