import type { Resource } from "./types";

export const inventory: Resource = {
  key: "inventory", title: "Inventory", singular: "Product", model: "product",
  fields: [
    { name: "sku", label: "SKU", type: "text", required: true, list: true, search: true },
    { name: "name", label: "Name", type: "text", required: true, list: true, search: true },
    { name: "unitPrice", label: "Sale price", type: "money", required: true, list: true },
    { name: "unitCost", label: "Cost price", type: "money", required: true, list: true },
    { name: "reorderLevel", label: "Reorder level", type: "int", required: true, list: true },
  ],
};
