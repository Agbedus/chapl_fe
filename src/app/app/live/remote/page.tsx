import { redirect } from "next/navigation";

import { ControlDeck } from "@/components/control-deck";
import { LiveRefresh } from "@/components/live-refresh";
import { ServiceDeck } from "@/components/service-deck";
import { canRead, canWrite } from "@/lib/access";
import { api } from "@/lib/api";
import { deckScope, loadBoards, loadDeck } from "@/lib/deck-data";
import type { Schemas } from "@/lib/generated/api";
import { currentChurchId, requireMe } from "@/lib/session";

export const metadata = { title: "Control deck — Christli" };

/**
 * The control deck: moving the slides, the run of service, their words
 * and their look, on one page for a phone, a tablet or the computer.
 *
 * On the computer the page is itself a screen (`ServiceDeck`), so it can
 * prepare the run and open the audience window with nothing else open.
 * From a phone it finds the leader's own screens and those of every open
 * service they could run; the API checks each signal against the
 * service, so the list here is a courtesy, not the lock.
 */
export default async function ControlDeckPage({ searchParams }: { searchParams: Promise<{ session?: string }> }) {
  const { session } = await searchParams;
  const me = await requireMe("/app/live/remote");
  const churchId = await currentChurchId();
  if (!canWrite(me, "attendance") || (me.is_platform_staff && !churchId)) redirect("/app/live");

  const listed = await api<Schemas["CheckInSessionList"]>("/attendance/check-in/sessions");
  const open = listed.ok ? listed.data.items.filter((s) => s.is_open).map((s) => s.id) : [];
  const chosen = open.find((id) => id === session) ?? open[0];
  const board = chosen ? (await loadBoards([chosen]))[0] : undefined;
  const { deck } = await loadDeck({ churchId, leader: canRead(me, "attendance"), opener: true, fallbackName: board?.data.branch_name ?? "Our church" });

  return (
    <>
      {open.length > 0 && <LiveRefresh prefix="service." fallback={20} />}
      <ServiceDeck key={board?.id ?? "no-service"} scopeKey={deckScope(churchId, deck.church, board?.id)} live={board?.data ?? null} {...deck} />
      <ControlDeck sessions={open} session={board?.id} source={{ ...deck, live: board?.data ?? null }} />
    </>
  );
}
