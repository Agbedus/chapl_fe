import Link from "next/link";
import { redirect } from "next/navigation";

import { signIn } from "@/app/actions/auth";
import { AuthShell } from "@/components/auth-shell";
import { SignInForm } from "@/app/signin/form";
import { Notice } from "@/components/ui/form";
import { safePath } from "@/lib/safe-path";
import { getMe } from "@/lib/session";

export const metadata = { title: "Sign in — Christli" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  // Already signed in: go where the link was taking them.
  if (await getMe()) redirect(safePath(params.next) ?? "/app");

  const note =
    params.verified ? "Your email is confirmed. Sign in to continue."
    : params.reset ? "Your password has been reset. Sign in with the new one."
    : params.changed ? "Password changed. Sign in again."
    : params.deleting ? "Your account will be deleted in 30 days. Signing in before then keeps it."
    : params.expired ? "Your session ended. Sign in to continue."
    : null;

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in"
      lede="Your church, its branches and cells — in one place."
      footer={
        <>
          No account yet?{" "}
          <Link href="/register" className="font-medium text-ink hover:underline">
            Create one
          </Link>
          <span className="mx-2 text-ink-3">·</span>
          <Link href="/forgot-password" className="font-medium text-ink hover:underline">
            Forgot password
          </Link>
        </>
      }
    >
      {note && (
        <div className="mb-5">
          <Notice kind="success">{note}</Notice>
        </div>
      )}
      <SignInForm action={signIn} next={params.next ?? ""} />
    </AuthShell>
  );
}
