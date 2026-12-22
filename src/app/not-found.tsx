import Link from "next/link";

import { AuthShell } from "@/components/auth-shell";

export const metadata = { title: "Not found — Christli" };

/** An address nothing answers, outside the signed-in product. */
export default function NotFound() {
  return (
    <AuthShell
      eyebrow="Not found"
      title="There is no page here"
      lede="The link may be old, or mistyped. A shared sermon or event that has been taken down lands here too."
    >
      <div className="flex flex-wrap gap-2">
        <Link href="/" className="btn btn-primary">Go to the home page</Link>
        <Link href="/app" className="btn btn-quiet">Open Christli</Link>
      </div>
    </AuthShell>
  );
}
