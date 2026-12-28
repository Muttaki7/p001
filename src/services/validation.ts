import { z } from "zod";
import type { Field, Resource } from "../modules/types";
import { AppError } from "../lib/errors";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "must be a date")
  .refine((s) => !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s), "must be a real date")
  .transform((s) => new Date(s));
const moneySchema = z.string().regex(/^\d{1,10}(\.\d{1,2})?$/, "must be a positive amount with up to 2 decimals");
const intSchema = z.string().regex(/^\d{1,8}$/, "must be a whole number").transform(Number);

function schemaFor(field: Field): z.ZodType {
  switch (field.type) {
    case "date": return dateSchema;
    case "money": return moneySchema;
    case "int": case "employee": return intSchema;
    case "email": return z.email("must be an email address");
    case "select": return z.enum(field.options as [string, ...string[]], "has an unknown value");
    case "textarea": return z.string().max(190, "is too long (190 characters at most)");
    default: return z.string().max(190, "is too long (190 characters at most)");
  }
}

export type Input = Record<string, string | undefined>;

export function parseRecord(resource: Resource, input: Input) {
  const values: Record<string, unknown> = {};
  for (const field of resource.fields) {
    const raw = (input[field.name] ?? "").trim();
    if (!raw) {
      if (field.required) throw new AppError(`${field.label} is required.`);
      values[field.name] = null;
      continue;
    }
    const result = schemaFor(field).safeParse(raw);
    if (!result.success) throw new AppError(`${field.label} ${result.error.issues[0].message}.`);
    values[field.name] = result.data;
  }
  const problem = resource.check?.(values);
  if (problem) throw new AppError(problem);
  return values;
}

export interface Line { productId: number; quantity: number; unitPrice: string }

export function parseLines(lines: { productId: string; quantity: string; unitPrice: string }[]): Line[] {
  const filled = lines.filter((l) => l.productId);
  if (!filled.length) throw new AppError("Add at least one product line.");
  if (filled.length > 100) throw new AppError("An order can have at most 100 lines.");
  return filled.map((l, i) => {
    const productId = intSchema.safeParse(l.productId);
    const quantity = intSchema.safeParse(l.quantity);
    const unitPrice = moneySchema.safeParse(l.unitPrice);
    if (!productId.success || !quantity.success || !unitPrice.success || quantity.data < 1) {
      throw new AppError(`Line ${i + 1}: check the product, quantity and price.`);
    }
    return { productId: productId.data, quantity: quantity.data, unitPrice: unitPrice.data };
  });
}

export const lineTotal = (lines: Line[]) =>
  (lines.reduce((sum, l) => sum + l.quantity * Math.round(Number(l.unitPrice) * 100), 0) / 100).toFixed(2);

export const passwordRule = z.string().min(10, "Password needs at least 10 characters.").max(100);
export const pinRule = z.string().regex(/^\d{6}$/, "PIN must be exactly 6 digits.");

/** Parses one value, turning a failure into a form message. */
export const check = <T>(schema: z.ZodType<T>, value: unknown): T => {
  const result = schema.safeParse(value);
  if (!result.success) throw new AppError(result.error.issues[0].message);
  return result.data;
};
