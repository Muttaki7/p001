import { AppError } from "../../lib/errors";

export interface State { error?: string; ok?: string }

/** Turns expected errors into form messages; anything else stays an error. */
export async function attempt(work: () => Promise<unknown>, ok?: string): Promise<State> {
  try {
    await work();
    return { ok };
  } catch (e) {
    if (e instanceof AppError) return { error: e.message };
    throw e;
  }
}

export const inputOf = (form: FormData) =>
  Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
