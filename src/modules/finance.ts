import type { Resource } from "./types";

export const finance: Resource = {
  key: "finance", title: "Finance", singular: "Finance entry", model: "financeEntry",
  refPrefix: "FIN", workflow: true, dateField: "date",
  fields: [
    { name: "date", label: "Date", type: "date", required: true, list: true },
    { name: "type", label: "Type", type: "select", options: ["INCOME", "EXPENSE"], required: true, list: true, filter: true },
    { name: "category", label: "Category", type: "select", options: ["Sales", "Purchases", "Rent", "Utilities", "Salaries", "Transport", "Other"], required: true, list: true, filter: true },
    { name: "description", label: "Description", type: "text", required: true, list: true, search: true },
    { name: "amount", label: "Amount", type: "money", required: true, list: true },
  ],
};
