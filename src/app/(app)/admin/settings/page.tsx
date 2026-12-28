import { notFound } from "next/navigation";
import { settingsAction } from "../../../actions/admin";
import { ActionForm } from "../../../../components/ActionForm";
import { requireUser } from "../../../../lib/session";
import { getSettings } from "../../../../lib/settings";

export default async function SettingsPage() {
  if ((await requireUser()).role !== "OWNER") notFound();
  const settings = await getSettings();
  return (
    <>
      <h1>Settings</h1>
      <ActionForm action={settingsAction} className="card">
        <div className="grid">
          <label>Company name<input name="companyName" defaultValue={settings.companyName} required /></label>
          <label>Currency code<input name="currency" defaultValue={settings.currency} maxLength={3} required /></label>
          <label>Time zone<input name="timeZone" list="zones" defaultValue={settings.timeZone} required /></label>
          <datalist id="zones">{Intl.supportedValuesOf("timeZone").map((z) => <option key={z} value={z} />)}</datalist>
        </div>
        <button>Save settings</button>
      </ActionForm>
    </>
  );
}
