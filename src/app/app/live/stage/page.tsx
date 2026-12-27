import { redirect } from "next/navigation";

import { StageDisplay } from "@/components/stage-display";
import { canWrite } from "@/lib/access";
import { api } from "@/lib/api";
import type { Schemas } from "@/lib/generated/api";
import { currentChurchId, requireMe } from "@/lib/session";

export const metadata = { title: "Preacher’s screen — Christli" };

/**
 * The screen facing the platform: the words on the wall, the ones after
 * them, and the clock. It only listens, so nothing here moves a slide.
 */
export default async function StagePage({ searchParams }: { searchParams: Promise<{ session?: string; screen?: string }> }) {
  const { session, screen } = await searchParams;
  const me = await requireMe("/app/live/stage");
  if (!canWrite(me, "attendance") || (me.is_platform_staff && !(await currentChurchId()))) redirect("/app/live");
  const listed = await api<Schemas["CheckInSessionList"]>("/attendance/check-in/sessions");
  const open = listed.ok ? listed.data.items.filter((s) => s.is_open).map((s) => s.id) : [];
  return <StageDisplay sessions={open} session={session} screenId={screen} />;
}
