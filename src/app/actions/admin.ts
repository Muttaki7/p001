"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "../../lib/session";
import { addDepartment, removeGrant, saveGrant, saveSettings, saveUser, updateAccount } from "../../services/admin";
import { attempt, inputOf, type State } from "./result";

async function run(form: FormData, work: (user: Awaited<ReturnType<typeof requireUser>>) => Promise<unknown>) {
  const user = await requireUser();
  const state = await attempt(() => work(user), "Saved.");
  revalidatePath("/", "layout");
  return state;
}

export async function saveUserAction(id: number | null, _: State, form: FormData): Promise<State> {
  const state = await run(form, (u) => saveUser(u, id, inputOf(form)));
  if (state.error) return state;
  redirect("/admin/users");
}
export async function grantAction(_: State, form: FormData) { return run(form, (u) => saveGrant(u, inputOf(form))); }
export async function revokeAction(id: number) {
  await removeGrant(await requireUser(), id);
  revalidatePath("/admin/users");
}
export async function departmentAction(_: State, form: FormData) { return run(form, (u) => addDepartment(u, String(form.get("name") ?? ""))); }
export async function settingsAction(_: State, form: FormData) { return run(form, (u) => saveSettings(u, inputOf(form))); }
export async function accountAction(_: State, form: FormData) { return run(form, (u) => updateAccount(u, inputOf(form))); }
