"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

import { SHAPES, type PresentationStyle } from "@/lib/presentation";

/**
 * The picture inside the window: the whole of it, or the shape the church's
 * screen really is, masked in black. Slides are sized in this frame's own
 * units (`--slide-w` and `cqh`), never the window's, so one shape is one layout.
 */
export function DeckScreen({ appearance, message, moves, children }: { appearance: PresentationStyle; message?: string; moves: boolean; children: ReactNode }) {
  const shape = SHAPES[appearance.aspect];
  return (
    <div className="presenter-screen" data-shape={shape ? "" : undefined} style={shape ? { "--shape": shape } as CSSProperties : undefined}>
      <div className="presenter-inner">
        {children}
        <LowerThird text={message ?? ""} moves={moves} />
      </div>
    </div>
  );
}

/** As long as the way out takes in `globals.css` (`lt-out`). */
const LEAVING = 520;

/**
 * Words over the slide: a pane of glass that opens softly away from one
 * ringed dot, with the words coming into focus as it does. One movement,
 * not a sequence. It slips away quicker, and a new message waits for it.
 * The first line of `text` is the headline, the rest the line under it.
 */
function LowerThird({ text, moves }: { text: string; moves: boolean }) {
  const [shown, setShown] = useState(text);
  if (!shown && text) setShown(text);
  const leaving = shown !== text;

  useEffect(() => {
    if (!leaving) return;
    const still = !moves || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setShown(text), still ? 0 : LEAVING);
    return () => window.clearTimeout(timer);
  }, [leaving, text, moves]);

  if (!shown) return null;
  const [headline, ...rest] = shown.split("\n");
  const under = rest.join(" ").trim();
  return (
    <div key={shown} className="lt" data-leaving={leaving ? "" : undefined} role="status">
      <span className="lt-dot" aria-hidden />
      <p className="lt-head">{headline}</p>
      {under && <p className="lt-under">{under}</p>}
    </div>
  );
}
