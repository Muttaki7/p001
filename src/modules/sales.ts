import type { Resource } from "./types";

export const sales: Resource = {
  key: "sales", title: "Sales", singular: "Sales order", model: "salesOrder",
  refPrefix: "SO", workflow: true, dateField: "date",
  lines: { label: "Delivered", stockSign: -1, entryType: "INCOME", priceFrom: "unitPrice" },
  fields: [
    { name: "date", label: "Order date", type: "date", required: true, list: true },
    { name: "customerName", label: "Customer", type: "text", required: true, list: true, search: true },
    { name: "notes", label: "Notes", type: "textarea", search: true },
  ],
};
