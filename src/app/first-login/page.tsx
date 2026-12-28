import { redirect } from "next/navigation";
import { firstLoginAction, logoutAction } from "../actions/auth";
import { ActionForm } from "../../components/ActionForm";
import { currentUser } from "../../lib/session";

export default async function FirstLoginPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (!user.mustChangePassword) redirect("/");
  return (
    <main className="auth">
      <ActionForm action={firstLoginAction} className="card">
        <h1>Set your own password</h1>
        <p className="muted">The initial password and PIN are public. Replace both to continue.</p>
        <label>New password (10+ characters)<input name="password" type="password" minLength={10} required autoComplete="new-password" /></label>
        <label>Confirm password<input name="confirmPassword" type="password" required autoComplete="new-password" /></label>
        <label>New 6-digit PIN<input name="pin" type="password" inputMode="numeric" pattern="\d{6}" maxLength={6} required autoComplete="off" /></label>
        <button type="submit">Save and continue</button>
      </ActionForm>
      <form action={logoutAction}><button className="ghost">Sign out</button></form>
    </main>
  );
}
