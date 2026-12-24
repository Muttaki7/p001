"use client";
import { useState } from "react";

export interface ProductOption { id: number; label: string; price: string }
export interface LineValue { key: number; productId: string; quantity: string; unitPrice: string }

export function LineEditor({ products, initial, currency }: { products: ProductOption[]; initial: LineValue[]; currency: string }) {
  const blank = (key: number): LineValue => ({ key, productId: "", quantity: "1", unitPrice: "" });
  const [lines, setLines] = useState(initial.length ? initial : [blank(0)]);
  const change = (key: number, patch: Partial<LineValue>) =>
    setLines((all) => all.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const total = lines.reduce((sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0), 0);
  return (
    <div className="lines wide">
      <h2>Products</h2>
      {lines.map((line, i) => (
        <div className="line" key={line.key}>
          <select name="line_product" aria-label={`Product ${i + 1}`} value={line.productId}
            onChange={(e) => change(line.key, { productId: e.target.value, unitPrice: products.find((p) => String(p.id) === e.target.value)?.price ?? "" })}>
            <option value="">Choose a product</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
          <input name="line_quantity" aria-label={`Quantity ${i + 1}`} type="number" min="1" value={line.quantity} onChange={(e) => change(line.key, { quantity: e.target.value })} />
          <input name="line_price" aria-label={`Unit price ${i + 1}`} inputMode="decimal" value={line.unitPrice} onChange={(e) => change(line.key, { unitPrice: e.target.value })} />
          <button type="button" className="ghost" onClick={() => setLines((all) => (all.length > 1 ? all.filter((l) => l.key !== line.key) : all))}>Remove</button>
        </div>
      ))}
      <div className="row between">
        <button type="button" className="ghost" onClick={() => setLines((all) => [...all, blank(Math.max(...all.map((l) => l.key)) + 1)])}>Add line</button>
        <strong>Total: {currency} {total.toFixed(2)}</strong>
      </div>
    </div>
  );
}
