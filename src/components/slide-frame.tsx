"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { SlideCanvas, type DeckData, type Slide } from "@/components/deck-slides";
import { DeckScreen } from "@/components/deck-screen";
import { SHAPES, type PresentationStyle } from "@/lib/presentation";

/** The longer side a preview is laid out at, before it is scaled to fit. */
const LONG = 1280;

/**
 * A slide exactly as the wall draws it, small. Slides are sized in the
 * screen's own units, so the same component is drawn into a frame with a
 * screen of its own and the frame is scaled down. Nothing in it can be
 * pressed, and nothing in it moves.
 */
export function SlideFrame({ slide, appearance, data, blank = false, message, label }: {
  slide?: Slide; appearance: PresentationStyle; data: DeckData; blank?: boolean; message?: string; label: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [body, setBody] = useState<HTMLElement | null>(null);
  // Drawn in the shape of the screen it stands for; one that fills its screen is drawn 16:9.
  const shape = SHAPES[appearance.aspect] ?? 16 / 9;
  const width = Math.round(shape >= 1 ? LONG : LONG * shape), height = Math.round(shape >= 1 ? LONG / shape : LONG);

  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const fit = new ResizeObserver(([entry]) => node.style.setProperty("--fit", String(Math.round(Math.min(entry.contentRect.width / width, entry.contentRect.height / height) * 10000) / 10000)));
    fit.observe(node);
    return () => fit.disconnect();
  }, [width, height]);

  // The frame wears what the page wears: its styles, its fonts, its theme.
  useEffect(() => {
    if (!body) return;
    const dress = () => {
      const inside = frame.current?.contentDocument;
      if (!inside) return;
      inside.documentElement.className = document.documentElement.className;
      inside.body.className = document.body.className;
    };
    dress();
    const theme = new MutationObserver(dress);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => theme.disconnect();
  }, [body]);

  const loaded = () => {
    const inside = frame.current?.contentDocument;
    if (!inside) return;
    for (const sheet of document.querySelectorAll('link[rel="stylesheet"], style')) inside.head.append(inside.importNode(sheet, true));
    setBody(inside.body);
  };

  return (
    <div ref={box} className="cd-frame" role="img" aria-label={label}>
      <iframe ref={frame} style={{ width, height }} srcDoc="<!doctype html><html><head></head><body></body></html>" onLoad={loaded} title={label} tabIndex={-1} aria-hidden />
      {body && createPortal(
        <div className="presenter" data-mode={appearance.mode} data-motion="off" data-blank={blank ? "" : undefined}>
          <DeckScreen appearance={appearance} message={message} moves={false}>
            {slide && <SlideCanvas key={slide.id} slide={slide} appearance={appearance} data={data} />}
          </DeckScreen>
        </div>,
        body,
      )}
    </div>
  );
}
