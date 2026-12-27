"use client";

import { useEffect, useLayoutEffect, useRef, type HTMLAttributes, type RefObject } from "react";

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * One highlight that travels to whichever item is chosen, instead of one
 * going out and another coming on. It is the parent's `::before`
 * (`.slides-to`), sized and placed through four variables written to the
 * node, so nothing re-renders to move it.
 */
export function useSlidingMark(box: RefObject<HTMLElement | null>, chosen: string) {
  useBeforePaint(() => {
    const node = box.current;
    if (!node || node.hasAttribute("data-dragging")) return;
    const place = () => {
      const item = node.querySelector<HTMLElement>(chosen);
      node.toggleAttribute("data-marked", Boolean(item?.offsetWidth));
      if (!item?.offsetWidth) { node.removeAttribute("data-slides"); return; }
      node.style.setProperty("--mx", `${item.offsetLeft}px`);
      node.style.setProperty("--my", `${item.offsetTop}px`);
      node.style.setProperty("--mw", `${item.offsetWidth}px`);
      node.style.setProperty("--mh", `${item.offsetHeight}px`);
    };
    place();
    // It appears where it belongs and travels only after that.
    const frame = requestAnimationFrame(() => { if (node.hasAttribute("data-marked")) node.setAttribute("data-slides", ""); });
    const sized = new ResizeObserver(place);
    sized.observe(node);
    return () => { cancelAnimationFrame(frame); sized.disconnect(); };
  });
}

/** A row of choices with one highlight that slides between them. */
export function Segment({ label, className = "cd-segment", ...rest }: { label: string } & HTMLAttributes<HTMLDivElement>) {
  const box = useRef<HTMLDivElement>(null);
  useSlidingMark(box, '[aria-pressed="true"]');
  return <div {...rest} ref={box} role="group" aria-label={label} className={`${className} slides-to`} />;
}
