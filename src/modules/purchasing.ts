import type { Resource } from "./types";

export const purchasing: Resource = {
  key: "purchasing", title: "Purchasing", singular: "Purchase order", model: "purchaseOrder",
  refPrefix: "PO", workflow: true, dateField: "date",
  lines: { label: "Received", stockSign: 1, entryType: "EXPENSE", priceFrom: "unitCost" },
  fields: [
    { name: "date", label: "Order date", type: "date", required: true, list: true },
    { name: "supplierName", label: "Supplier", type: "text", required: true, list: true, search: true },
    { name: "notes", label: "Notes", type: "textarea", search: true },
  ],
};
