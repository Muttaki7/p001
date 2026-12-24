import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "../../src/lib/csv";
import { hashSecret, newOtp, verifySecret } from "../../src/lib/password";
import { forecastNext, stockRisks, unusualAmounts } from "../../src/services/analytics";
import { can, canModify, readScope, type Actor } from "../../src/lib/permissions";
import { RESOURCES } from "../../src/modules";
import { lineTotal, parseLines, parseRecord } from "../../src/services/validation";

const actor = (role: Actor["role"], extra: Partial<Actor> = {}): Actor => ({ id: 1, role, departmentId: 10, grants: [], ...extra });

describe("permissions", () => {
  it("keeps auditors read-only", () => {
    expect(can(actor("AUDITOR"), "finance", "view")).toBe(true);
    for (const a of ["create", "edit", "delete", "approve"] as const) expect(can(actor("AUDITOR"), "finance", a)).toBe(false);
  });
  it("hides finance and employees from staff and blocks approval", () => {
    expect(can(actor("STAFF"), "finance", "view")).toBe(false);
    expect(can(actor("STAFF"), "hr", "view")).toBe(false);
    expect(can(actor("STAFF"), "sales", "approve")).toBe(false);
  });
  it("scopes reads to own and granted departments", () => {
    const m = actor("MANAGER", { grants: [{ departmentId: 20, module: "inventory" }] });
    expect(readScope(m, "inventory")).toEqual({ departmentId: { in: [10, 20] } });
    expect(readScope(m, "sales")).toEqual({ departmentId: { in: [10] } });
    expect(readScope(actor("OWNER"), "sales")).toEqual({});
  });
  it("never lets a grant allow changes", () => {
    const m = actor("MANAGER", { grants: [{ departmentId: 20, module: "inventory" }] });
    expect(canModify(m, "inventory", "edit", { departmentId: 20, createdById: 2 })).toBe(false);
  });
  it("limits staff to their own records", () => {
    expect(canModify(actor("STAFF"), "sales", "edit", { departmentId: 10, createdById: 2 })).toBe(false);
    expect(canModify(actor("STAFF"), "sales", "edit", { departmentId: 10, createdById: 1 })).toBe(true);
  });
});

describe.each(RESOURCES)("$key validation", (resource) => {
  const sample: Record<string, string> = { date: "2026-01-15", int: "5", money: "10.50", text: "Sample", textarea: "Sample", email: "a@example.com", employee: "1" };
  const valid = Object.fromEntries(resource.fields.map((f) => [f.name, f.options?.[0] ?? sample[f.type]]));
  it("accepts a complete record", () => expect(() => parseRecord(resource, valid)).not.toThrow());
  it("rejects a missing required field", () => {
    const field = resource.fields.find((f) => f.required)!;
    expect(() => parseRecord(resource, { ...valid, [field.name]: "" })).toThrow(`${field.label} is required.`);
  });
});

describe("analysis", () => {
  it("forecasts a straight trend and refuses short history", () => {
    expect(forecastNext([100, 200, 300])).toBe(400);
    expect(forecastNext([300, 100, 0])).toBe(0);
    expect(forecastNext([100, 200])).toBeNull();
  });
  it("flags only amounts far above their category", () => {
    const rows = [10, 11, 12, 100].map((amount) => ({ category: "Rent", amount }));
    expect(unusualAmounts(rows).map((r) => r.amount)).toEqual([100]);
    expect(unusualAmounts(rows.slice(1))).toEqual([]);
  });
  it("predicts stock-outs and suggests an order", () => {
    const [risk, ...rest] = stockRisks([
      { id: 1, name: "Fast", quantity: 10, reorderLevel: 5, used: 90 },
      { id: 2, name: "Idle", quantity: 50, reorderLevel: 5, used: 0 },
    ]);
    expect(risk).toMatchObject({ name: "Fast", daysLeft: 10, reorder: 25 });
    expect(rest).toEqual([]);
  });
});

describe("values", () => {
  it("rejects impossible dates and negative money", () => {
    const finance = RESOURCES[0];
    const base = { date: "2026-02-30", type: "INCOME", category: "Sales", description: "x", amount: "5" };
    expect(() => parseRecord(finance, base)).toThrow("Date");
    expect(() => parseRecord(finance, { ...base, date: "2026-02-20", amount: "-5" })).toThrow("Amount");
  });
  it("totals order lines without float drift", () => {
    expect(lineTotal(parseLines([{ productId: "1", quantity: "3", unitPrice: "0.10" }]))).toBe("0.30");
    expect(() => parseLines([])).toThrow();
  });
  it("neutralises spreadsheet formulas in CSV", () => {
    expect(csvCell("=1+1")).toBe(`"'=1+1"`);
    expect(csvCell('a"b')).toBe('"a""b"');
    expect(toCsv(["h"], [["v"]])).toBe('"h"\r\n"v"\r\n');
  });
  it("hashes secrets and makes 6-digit codes", async () => {
    const stored = await hashSecret("123456");
    expect(stored).not.toContain("123456");
    expect(await verifySecret("123456", stored)).toBe(true);
    expect(await verifySecret("654321", stored)).toBe(false);
    expect(newOtp()).toMatch(/^\d{6}$/);
  });
});
