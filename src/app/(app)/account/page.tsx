import { accountAction } from "../../actions/admin";
import { ActionForm } from "../../../components/ActionForm";
import { requireUser } from "../../../lib/session";

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <>
      <h1>My account</h1>
      <ActionForm action={accountAction} className="card">
        <div className="grid">
          <label>Second sign-in step
            <select name="mfaMethod" defaultValue={user.mfaMethod}><option value="PIN">PIN</option><option value="SMS">SMS code</option></select>
          </label>
          <label>Phone<input name="phone" defaultValue={user.phone ?? ""} placeholder="+8801XXXXXXXXX" /></label>
          <label>New PIN (6 digits)<input name="newPin" type="password" inputMode="numeric" maxLength={6} autoComplete="off" /></label>
          <label>New password<input name="newPassword" type="password" autoComplete="new-password" /></label>
          <label>Current password (required)<input name="currentPassword" type="password" required autoComplete="current-password" /></label>
        </div>
        <button>Save</button>
      </ActionForm>
    </>
  );
}
