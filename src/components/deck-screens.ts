"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

import { isThisTab } from "@/components/service-deck";
import { sendDeck, type DeckMessage } from "@/lib/deck";

export type Screen = DeckMessage & { screenId: string; serviceKey: string; lastSeen: number };

/** A screen not heard from for this long is gone. */
const LOST = 12_000;

/**
 * The screens there are, as they report themselves: the control deck and
 * the preacher's screen both listen through this.
 *
 * It says hello every four seconds while the page is looked at, on the
 * reader's own channel and on each open service's; every screen answers.
 * A screen's run is big and seldom changes, so a hello asks for it
 * (`want`) only when the one held is not the one the screen now names.
 */
export function useDeckScreens(sessions: string[], onHeard?: (message: Screen, newRun: boolean) => void) {
  const [screens, setScreens] = useState<Record<string, Screen>>({});
  const [own, setOwn] = useState("");
  const [now, setNow] = useState(0);
  const runs = useRef<Record<string, string>>({});
  const sessionsKey = sessions.join(",");
  const heard = useEffectEvent((message: Screen, newRun: boolean) => onHeard?.(message, newRun));

  useEffect(() => {
    const ids = sessionsKey ? sessionsKey.split(",") : [];
    let want = true;
    const sayHello = () => {
      const asked = want ? { want } : {};
      want = false;
      window.dispatchEvent(new CustomEvent<DeckMessage>("chapl:live", { detail: { type: "deck.hello", ...asked } }));
      void sendDeck({ action: "hello", ...asked });
      for (const sessionId of ids) void sendDeck({ action: "hello", sessionId, ...asked });
    };
    // Connecting announces itself twice; one hello a second is enough.
    let last = -Infinity;
    const hello = () => {
      if (performance.now() - last < 1000) return;
      last = performance.now();
      sayHello();
    };
    const onLive = (event: Event) => {
      const message = (event as CustomEvent<DeckMessage>).detail;
      if (!message) return;
      if (["connected", "ready", "resync"].includes(message.type ?? "")) { want = true; hello(); return; }
      if (message.type !== "deck.screen" && message.type !== "deck.state") return;
      if (!message.screenId || !message.serviceKey) return;
      const peer: Screen = { ...message, screenId: message.screenId, serviceKey: message.serviceKey, lastSeen: Date.now() };
      // A report keeps what it leaves out: the service it was last heard
      // on, and the run, which is only resent when it changes.
      if (!peer.session_id) delete peer.session_id;
      if (!peer.run) delete peer.run;
      const newRun = Boolean(peer.run) && runs.current[peer.screenId] !== peer.runId;
      if (peer.run) runs.current[peer.screenId] = peer.runId ?? "";
      else if (peer.runId && runs.current[peer.screenId] !== peer.runId) { want = true; hello(); }
      if (isThisTab(peer.screenId)) setOwn(peer.screenId);
      setScreens((previous) => ({ ...previous, [peer.screenId]: { ...previous[peer.screenId], ...peer } }));
      heard(peer, newRun);
    };
    window.addEventListener("chapl:live", onLive);
    sayHello();
    window.dispatchEvent(new Event("chapl:live-probe"));
    const clock = window.setInterval(() => setNow(Date.now()), 1000);
    // The hello is the screens' heartbeat, asked only while this page is
    // looked at: a pocketed phone keeps every screen quiet.
    const discover = window.setInterval(() => { if (document.visibilityState === "visible") hello(); }, 4000);
    const onVisible = () => { if (document.visibilityState === "visible") hello(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("chapl:live", onLive);
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(clock);
      window.clearInterval(discover);
    };
  }, [sessionsKey]);

  const here = (screen: Screen) => now - screen.lastSeen < LOST;
  return { screens, own, now, here, online: Object.values(screens).filter(here) };
}
