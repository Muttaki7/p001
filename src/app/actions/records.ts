"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AppError } from "../../lib/errors";
import { requireUser } from "../../lib/session";
import { resourceFor } from "../../modules";
import { createRecord, deleteRecord, updateRecord } from "../../services/records";
import { runStep, type Step } from "../../services/workflow";
import { attempt, inputOf, type State } from "./result";

function resource(key: string) {
  const found = resourceFor(key);
  if (!found) throw new AppError("Unknown record type.");
  return found;
}

export async function saveRecordAction(key: string, id: number | null, _: State, form: FormData): Promise<State> {
  const user = await requireUser();
  const products = form.getAll("line_product").map(String);
  const lines = products.map((productId, i) => ({
    productId,
    quantity: String(form.getAll("line_quantity")[i] ?? ""),
    unitPrice: String(form.getAll("line_price")[i] ?? ""),
  }));
  let saved = id;
  const state = await attempt(async () => {
    if (id === null) saved = await createRecord(user, resource(key), inputOf(form), lines);
    else await updateRecord(user, resource(key), id, inputOf(form), lines);
  });
  if (state.error) return state;
  revalidatePath("/", "layout");
  redirect(`/m/${key}/${saved}`);
}

export async function stepAction(key: string, id: number, _: State, form: FormData): Promise<State> {
  const user = await requireUser();
  const step = String(form.get("step")) as Step;
  const state = await attempt(() => runStep(user, resource(key), id, step, String(form.get("note") ?? "")), "Done.");
  revalidatePath("/", "layout");
  return state;
}

export async function deleteAction(key: string, id: number, _: State): Promise<State> {
  const user = await requireUser();
  const state = await attempt(() => deleteRecord(user, resource(key), id));
  if (state.error) return state;
  revalidatePath("/", "layout");
  redirect(`/m/${key}`);
}
