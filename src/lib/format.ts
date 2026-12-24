export function money(value: unknown, currency: string): string {
  return `${currency} ${Number(value ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
/** Calendar date columns are stored as UTC midnight. */
export const day = (value: Date) => value.toISOString().slice(0, 10);
export const dateTime = (value: Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone, dateStyle: "medium", timeStyle: "short" }).format(value);
export const today = (timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date());
