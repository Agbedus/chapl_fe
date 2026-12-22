"use client";

import Link from "next/link";

import { AuthShell } from "@/components/auth-shell";

/**
 * A page outside the product failed to render. In production the error
 * carries no message, only a digest that matches the server's log line,
 * so that is what is shown: something a person can quote to support.
 */
export default function RootError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = typeof error === "object" && error && "digest" in error ? String(error.digest) : null;
  return (
    <AuthShell
      eyebrow="Something went wrong"
      title="This page could not be loaded"
      lede="Usually the server was busy or the connection dropped for a moment. Trying again is safe."
      footer={digest ? <>Reference <span className="tnum text-ink-2">{digest}</span></> : undefined}
    >
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" onClick={() => retry()}>Try again</button>
        <Link href="/" className="btn btn-quiet">Go to the home page</Link>
      </div>
    </AuthShell>
  );
}
