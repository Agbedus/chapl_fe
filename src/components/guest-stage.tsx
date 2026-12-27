"use client";

import { useEffect, useRef, useState } from "react";

import { stageLinkWorks } from "@/app/actions/deck";
import { StageView } from "@/components/stage-view";
import { useWallSurface } from "@/components/wall-surface";
import type { DeckNow, DeckStage } from "@/lib/deck";

/** What the API sends a guest (`services/stage.for_guests`), and all of it. */
type StageMessage = { type?: string; screenId?: string; presenting?: boolean; words?: DeckStage; timer?: DeckNow["timer"] };
type Showing = { screenId: string; words: DeckStage | null; timer?: DeckNow["timer"]; at: number };

/** The API asks the screens every eight seconds; two missed answers and one is gone. */
const LOST = 20_000;
/** It also pings that often, so this much silence is a dead line. */
const SILENT = 30_000;

/**
 * The preacher's screen for a guest with a link and no account. It has a
 * connection of its own that hears one service and can say nothing.
 *
 * A dropped line keeps the last words up: somebody is reading them aloud.
 */
export function GuestStage({ token, url }: { token: string; url: string }) {
  const surface = useRef<HTMLDivElement>(null);
  const [showing, setShowing] = useState<Showing | null>(null);
  const [connected, setConnected] = useState(false);
  const [over, setOver] = useState(false);
  const [now, setNow] = useState(0);
  useWallSurface(true, surface);

  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(clock);
  }, []);

  useEffect(() => {
    let socket: WebSocket | EventSource | null = null;
    let retry = 0, tries = 0, heardAt = 0, done = false;

    const drop = () => {
      const old = socket;
      socket = null;
      if (!old) return;
      old.onopen = old.onmessage = old.onerror = null;
      if (old instanceof WebSocket) old.onclose = null;
      old.close();
    };
    const connect = () => {
      window.clearTimeout(retry);
      drop();
      if (done) return;
      const to = new URL(url, window.location.origin);
      to.searchParams.set("token", token);
      const line = to.protocol.startsWith("http") ? new EventSource(to) : new WebSocket(to);
      socket = line;
      heardAt = Date.now();
      line.onopen = () => setConnected(true);
      line.onmessage = (event: MessageEvent<string>) => {
        heardAt = Date.now();
        tries = 0;
        let message: StageMessage;
        try { message = JSON.parse(event.data) as StageMessage; } catch { return; }
        const { screenId } = message;
        if (message.type !== "stage" || !screenId) return;
        setShowing((was) => {
          if (!message.presenting) return was?.screenId === screenId ? null : was;
          // Two screens on one service: stay with the first until it goes.
          if (was && was.screenId !== screenId && heardAt - was.at < LOST) return was;
          return { screenId, words: message.words ?? null, timer: message.timer, at: heardAt };
        });
      };
      if (line instanceof WebSocket) line.onclose = lost;
      else line.onerror = lost;
    };
    const lost = () => {
      drop();
      setConnected(false);
      // A closed service refuses the connection, and so does a bad signal.
      void stageLinkWorks(token).catch(() => null).then((works) => {
        if (done || socket) return;
        if (works === false) { done = true; setOver(true); return; }
        tries = Math.min(tries + 1, 5);
        window.clearTimeout(retry);
        retry = window.setTimeout(connect, Math.min(1000 * 2 ** (tries - 1), 15_000) + Math.random() * 500);
      });
    };
    const watch = window.setInterval(() => { if (socket && Date.now() - heardAt > SILENT) lost(); }, 5000);
    const back = () => { if (!done && document.visibilityState === "visible" && (!socket || Date.now() - heardAt > SILENT / 2)) { tries = 0; connect(); } };

    connect();
    window.addEventListener("online", back);
    document.addEventListener("visibilitychange", back);
    return () => {
      done = true;
      window.clearInterval(watch);
      window.clearTimeout(retry);
      window.removeEventListener("online", back);
      document.removeEventListener("visibilitychange", back);
      drop();
    };
  }, [token, url]);

  const here = showing && (!connected || now - showing.at < LOST) ? showing : null;
  return over ? <StageEnded /> : <StageView ref={surface} words={here?.words ?? null} timer={here?.timer} now={now} />;
}

export function StageEnded() {
  return <StageView words={null} now={0} waiting="This service has ended" />;
}
