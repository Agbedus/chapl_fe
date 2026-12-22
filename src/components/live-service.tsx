import { LiveBoard } from "@/components/live-board";
import { LiveRefresh } from "@/components/live-refresh";
import { api } from "@/lib/api";
import type { Schemas } from "@/lib/generated/api";

type Live = Schemas["LiveService"];

/**
 * A member's Sunday: on the dashboard while their service is open, their
 * branch's or the whole church's. It is the live board (`live-board.tsx`),
 * designed apart from the rest of the app because it is watched, not
 * worked through. When nothing is open it renders nothing but still
 * listens, so the board appears the moment a service opens.
 */
export async function SundayPanel() {
  const result = await api<Live | null>("/attendance/live");
  const live = result.ok ? result.data : null;
  if (!live) return <LiveRefresh prefix="service." fallback={300} />;
  return <LiveBoard live={live} leader={false} compact />;
}
