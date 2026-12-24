import { db } from "./db";

export const DEFAULT_SETTINGS = { companyName: "My Company Ltd.", currency: "USD", timeZone: "UTC" };
export type Settings = typeof DEFAULT_SETTINGS;

export async function getSettings(): Promise<Settings> {
  const rows = await db.setting.findMany();
  return { ...DEFAULT_SETTINGS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
}
