"use client";

import Link from "next/link";
import { useActionState } from "react";

import type { FormState } from "@/app/actions/auth";
import { Field, Notice, Submit } from "@/components/ui/form";
import { PasswordField } from "@/components/ui/password";

export function RegisterForm({
  action,
  minimumAge,
}: {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  /** From `LEGAL`, which is a server module, so it is passed in. */
  minimumAge: number;
}) {
  const [state, formAction] = useActionState(action, {});

  return (
    <form action={formAction} onReset={(event) => event.preventDefault()} className="space-y-4">
      {state.error && <Notice kind="error">{state.error}</Notice>}

      <Field label="Full name" name="full_name" required autoComplete="name" autoFocus />
      <Field
        label="Email"
        name="email"
        type="email"
        required
        autoComplete="email"
        error={state.fieldErrors?.email}
      />
      <PasswordField
        label="Password"
        name="password"
        variant="new"
        autoComplete="new-password"
        hint="At least 8 characters"
        avoidFields={["email", "full_name"]}
        error={state.fieldErrors?.password}
      />
      {/* Said before the press, not buried in a footer: creating an
          account is agreeing to the terms, and the age the policy sets. */}
      <p className="text-[12px] leading-relaxed text-ink-3">
        By creating an account you agree to the{" "}
        <Link href="/terms" className="text-ink-2 underline underline-offset-2 hover:text-ink">Terms of service</Link>{" "}
        and confirm you are {minimumAge} or older. The{" "}
        <Link href="/privacy" className="text-ink-2 underline underline-offset-2 hover:text-ink">Privacy policy</Link>{" "}
        says what happens to your details.
      </p>
      <Submit>Create account</Submit>

      <p className="text-[12px] leading-relaxed text-ink-3">
        We&apos;ll send a code to confirm the address before the account can be used.
      </p>
    </form>
  );
}
