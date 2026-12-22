"use client";

import Link from "next/link";

/**
 * A screen in the product failed. The shell around it — the nav, the top
 * bar — is still standing, so this sits where the page would have been
 * and the rest of Christli stays one click away. The digest matches the
 * server's log line, for whoever is asked to look.
 */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = typeof error === "object" && error && "digest" in error ? String(error.digest) : null;
  return (
    <div className="space-y-3 pb-8">
      <section className="sheet max-w-[560px]">
        <p className="eyebrow text-ruby">Something went wrong</p>
        <h1 className="head mt-2 text-[20px]">This page could not be loaded</h1>
        <p className="mt-2 text-[13px] leading-[1.6] text-ink-2">
          Usually the server was busy or the connection dropped for a moment. Trying again is safe,
          and the rest of Christli still works.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => retry()}>Try again</button>
          <Link href="/app" className="btn btn-quiet btn-sm">Dashboard</Link>
        </div>
        {digest && <p className="mt-4 text-[11px] text-ink-3">Reference <span className="tnum">{digest}</span></p>}
      </section>
    </div>
  );
}
