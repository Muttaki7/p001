import { day, money } from "../lib/format";
import type { Settings } from "../lib/settings";
import type { Field } from "../modules/types";
import type { Row } from "../services/records";

export function fieldText(field: Field, row: Row, settings: Settings): string {
  const value = row[field.name];
  if (value === null || value === undefined || value === "") return "-";
  if (field.type === "date") return day(value as Date);
  if (field.type === "money") return money(value, settings.currency);
  if (field.type === "employee") return (row.employee as { name: string }).name;
  return String(value);
}

export const Badge = ({ status }: { status: string }) => <span className={`badge ${status.toLowerCase()}`}>{status}</span>;
