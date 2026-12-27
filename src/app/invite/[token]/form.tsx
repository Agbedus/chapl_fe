"use client";

import Link from "next/link";
import { useActionState } from "react";

import type { FormState } from "@/app/actions/auth";
import { Field, Notice, Submit } from "@/components/ui/form";
import { PasswordField } from "@/components/ui/password";

export function AcceptForm({
  action,
  token,
  needsAccount,
  defaultName,
  minimumAge,
}: {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  token: string;
  needsAccount: boolean;
  defaultName: string;
  /** From `LEGAL`, a server module, so it is passed in. */
  minimumAge: number;
}) {
  const [state, formAction] = useActionState(action, {});

  return (
    <form action={formAction} onReset={(event) => event.preventDefault()} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="needs_account" value={needsAccount ? "1" : "0"} />

      {state.error && <Notice kind="error">{state.error}</Notice>}

      {needsAccount && (
        <>
          <Field
            label="Your name"
            name="full_name"
            required
            defaultValue={defaultName}
            autoComplete="name"
            autoFocus
          />
          <PasswordField
            label="Choose a password"
            name="password"
            variant="new"
            autoComplete="new-password"
            hint="At least 8 characters"
            avoidFields={["full_name"]}
            error={state.fieldErrors?.password}
          />
          <PasswordField
            label="Confirm password"
            name="confirm"
            variant="confirm"
            matches="password"
            autoComplete="new-password"
            error={state.fieldErrors?.confirm}
          />
        </>
      )}

      {needsAccount && (
        <p className="text-[12px] leading-relaxed text-ink-3">
          By creating an account you agree to the{" "}
          <Link href="/terms" className="text-ink-2 underline underline-offset-2 hover:text-ink">Terms of service</Link>{" "}
          and confirm you are {minimumAge} or older. The{" "}
          <Link href="/privacy" className="text-ink-2 underline underline-offset-2 hover:text-ink">Privacy policy</Link>{" "}
          says what happens to your details.
        </p>
      )}
      <Submit>{needsAccount ? "Create account and join" : "Accept invitation"}</Submit>
    </form>
  );
}
