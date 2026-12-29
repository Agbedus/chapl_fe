"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

// Registered once, for every landing component that animates.
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

let seen = { width: 0, height: 0 };

/**
 * The screen's height, for anything counted out by the scroll. On a touch
 * screen it holds still while the address bar comes and goes, and is read
 * again only when the width changes (a turn of the device); a count worked
 * out from the live height would skip each time the bar moved.
 */
export function steadyHeight() {
  const { innerWidth: width, innerHeight: height } = window;
  if (width !== seen.width || !ScrollTrigger.isTouch) seen = { width, height };
  return seen.height;
}

export { gsap, ScrollTrigger, useGSAP };
