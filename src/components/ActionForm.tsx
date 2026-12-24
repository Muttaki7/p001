"use client";
import { useActionState } from "react";
import type { State } from "../app/actions/result";

/** A form that shows the message returned by its server action. */
export function ActionForm({ action, children, className, confirm }: {
  action: (state: State, form: FormData) => Promise<State>;
  children: React.ReactNode;
  className?: string;
  confirm?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form
      action={formAction}
      className={className}
      // Keeps typed values when the server returns an error.
      onSubmit={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}
      onReset={(e) => e.preventDefault()}
    >
      {state.error && <p className="alert error" role="alert">{state.error}</p>}
      {state.ok && <p className="alert ok" role="status">{state.ok}</p>}
      <fieldset disabled={pending}>{children}</fieldset>
    </form>
  );
}
