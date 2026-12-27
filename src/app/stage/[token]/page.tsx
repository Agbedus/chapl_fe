import type { Metadata } from "next";

import { GuestStage, StageEnded } from "@/components/guest-stage";
import { api } from "@/lib/api";
import { liveUrl } from "@/lib/live-url";

/** The address is the key, so it is not indexed and not told to anybody. */
export const metadata: Metadata = {
  title: "Preacher’s screen — Christli",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/**
 * The preacher's screen by link, for a guest with no account. A leader
 * makes the link on the control deck; the API signs it, decides what it
 * may hear, and ends it with the service.
 */
export default async function GuestStagePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const valid = /^[\w-]{43}$/.test(token);
  const link = valid ? await api(`/public/stage/${token}`, { auth: false }) : null;
  // Only a plain "no" ends it: an API that is slow to wake is worth waiting for.
  if (!link || (!link.ok && link.error.status === 404)) return <StageEnded />;
  return <GuestStage token={token} url={liveUrl("stage")} />;
}
