"use client";

import { Maximize2 } from "lucide-react";
import { useSyncExternalStore, type CSSProperties, type ReactNode, type Ref } from "react";

import { talkClock, wallClock, type DeckNow, type DeckStage } from "@/lib/deck";

const never = () => () => {};
const canFill = () => Boolean(document.documentElement.requestFullscreen);
const no = () => false;

/** As large as the words allow: a line of a song fills the screen, a long reading still fits it. */
const sizeOf = (lines: string[]) => {
  const length = lines.join(" ").length;
  return length < 60 ? 7 : length < 140 ? 5.4 : length < 260 ? 4.2 : length < 450 ? 3.3 : 2.5;
};

/** The preacher's screen itself, for a leader's device and a guest's alike. */
export function StageView({ words, timer, now, waiting = "Waiting for the screen", children, ref }: {
  words: DeckStage | null; timer?: DeckNow["timer"]; now: number; waiting?: string; children?: ReactNode; ref?: Ref<HTMLDivElement>;
}) {
  // An iPhone has no full screen for a page, so it gets no button for it.
  const fills = useSyncExternalStore(never, canFill, no);
  const talk = timer && now ? talkClock(timer, now) : null;
  return (
    <div ref={ref} className="sd on-dark" tabIndex={-1}>
      <header className="sd-bar tnum">
        <span>{now > 0 && wallClock(now)}</span>
        {talk && <span className="sd-talk" data-over={talk.over ? "" : undefined} role="timer" aria-label="Sermon clock">{talk.text}</span>}
      </header>
      <main id="main" className="sd-words" style={{ "--sd-size": sizeOf(words?.lines ?? []) } as CSSProperties} aria-live="polite">
        {words ? <div key={words.id}>{words.heading && <p className="sd-kicker">{words.heading}</p>}{words.lines.map((line, i) => <p key={i}>{line}</p>)}</div>
          : <p className="sd-wait">{waiting}</p>}
      </main>
      <footer className="sd-next">
        {words?.next && <p><span>Next</span>{words.next}</p>}
        {fills && <button type="button" className="cd-icon" aria-label="Full screen" onClick={() => (document.fullscreenElement ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.())?.catch(() => {})}><Maximize2 className="h-4 w-4" aria-hidden /></button>}
        {children}
      </footer>
    </div>
  );
}
