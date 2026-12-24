import type { ModuleKey } from "../lib/permissions";

export type FieldType = "text" | "textarea" | "email" | "int" | "money" | "date" | "select" | "employee";

export interface Field {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: string[];
  /** Shown as a list column. */
  list?: boolean;
  /** Included in free-text search. */
  search?: boolean;
  /** Offered as a list filter (select fields). */
  filter?: boolean;
}

export interface Resource {
  key: ModuleKey;
  title: string;
  singular: string;
  model: "financeEntry" | "salesOrder" | "purchaseOrder" | "product" | "employee" | "leaveRequest";
  fields: Field[];
  /** Prefix for generated reference numbers. */
  refPrefix?: string;
  /** Records go through submit and approval. */
  workflow?: boolean;
  /** Orders have product lines and can be completed, which moves stock. */
  lines?: { label: "Delivered" | "Received"; stockSign: 1 | -1; entryType: "INCOME" | "EXPENSE"; priceFrom: "unitPrice" | "unitCost" };
  /** Field used by the from/to date filter. */
  dateField?: string;
  /** Cross-field validation; returns an error message. */
  check?: (values: Record<string, unknown>) => string | null;
}
