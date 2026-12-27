"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { useDeckScreens } from "@/components/deck-screens";
import { StageView } from "@/components/stage-view";
import { useWallSurface } from "@/components/wall-surface";
import { stageOf } from "@/lib/deck";

const never = () => () => {};
const yes = () => true;
const no = () => false;

/** The preacher's screen for somebody signed in who could run the service. */
export function StageDisplay({ sessions, session, screenId }: { sessions: string[]; session?: string; screenId?: string }) {
  const mounted = useSyncExternalStore(never, yes, no);
  const surface = useRef<HTMLDivElement>(null);
  useWallSurface(mounted, surface);
  const { online, now } = useDeckScreens(sessions);
  const showing = online.filter((s) => s.presenting);
  const screen = showing.find((s) => s.screenId === screenId) ?? showing.find((s) => s.session_id && s.session_id === session) ?? showing[0];
  const rows = screen?.run?.rows.filter((r) => r.on) ?? [];
  const at = screen?.slide ?? 0;

  if (!mounted) return null;
  return createPortal(
    <StageView ref={surface} words={stageOf(rows[at], rows[at + 1])} timer={screen?.now?.timer} now={now}>
      <Link href={`/app/live/remote${session ? `?session=${encodeURIComponent(session)}` : ""}`} className="cd-icon" aria-label="Close the preacher’s screen"><X className="h-4 w-4" aria-hidden /></Link>
    </StageView>,
    document.body,
  );
}
