"use server";
import { requireUser } from "../../lib/session";
import { askAssistant } from "../../services/assistant";
import { attempt, type State } from "./result";

export async function askAction(_: State, form: FormData): Promise<State> {
  const user = await requireUser();
  let answer = "";
  const state = await attempt(async () => {
    answer = await askAssistant(user, String(form.get("question") ?? ""));
  });
  return state.error ? state : { ok: answer };
}
