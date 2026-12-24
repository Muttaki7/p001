import { notFound } from "next/navigation";
import { settingsAction } from "../../../actions/admin";
import { ActionForm } from "../../../../components/ActionForm";
import { requireUser } from "../../../../lib/session";
import { getSettings } from "../../../../lib/settings";

const CURRENCIES = ["USD", "EUR", "GBP", "BDT", "INR", "PKR", "JPY", "CAD", "AUD", "SAR", "AED", "SGD", "MYR", "CNY"];

export default async function SettingsPage() {
  if ((await requireUser()).role !== "OWNER") notFound();
  const settings = await getSettings();
  const currencies = CURRENCIES.includes(settings.currency) ? CURRENCIES : [settings.currency, ...CURRENCIES];
  return (
    <>
      <h1>Settings</h1>
      <ActionForm action={settingsAction} className="card">
        <div className="grid">
          <label>Company name<input name="companyName" defaultValue={settings.companyName} required /></label>
          <label>Currency code<input name="currency" list="currencies" defaultValue={settings.currency} maxLength={3} required /></label>
          <datalist id="currencies">{currencies.map((c) => <option key={c} value={c} />)}</datalist>
          <label>Time zone<input name="timeZone" list="zones" defaultValue={settings.timeZone} required /></label>
          <datalist id="zones">{Intl.supportedValuesOf("timeZone").map((z) => <option key={z} value={z} />)}</datalist>
        </div>
        <p className="muted">Currency and time zone apply across the web app and APK.</p>
        <button>Save settings</button>
      </ActionForm>
    </>
  );
}
