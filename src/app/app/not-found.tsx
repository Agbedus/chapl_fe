import Link from "next/link";

export const metadata = { title: "Not found — Christli" };

/**
 * A record that is not there — a person, household or team that was
 * removed, or one in a church this account cannot see. Inside the shell,
 * so the way on is where it always is.
 */
export default function AppNotFound() {
  return (
    <div className="space-y-3 pb-8">
      <section className="sheet max-w-[560px]">
        <p className="eyebrow text-ink-3">Not found</p>
        <h1 className="head mt-2 text-[20px]">This isn&rsquo;t here</h1>
        <p className="mt-2 text-[13px] leading-[1.6] text-ink-2">
          It may have been removed, or it belongs to a church you are not looking at. Switch church
          from the top bar, or start from the dashboard.
        </p>
        <div className="mt-4">
          <Link href="/app" className="btn btn-primary btn-sm">Dashboard</Link>
        </div>
      </section>
    </div>
  );
}
