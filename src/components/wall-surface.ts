"use client";

import { useEffect, type RefObject } from "react";

/**
 * A full-screen surface over the app: the page behind it is still and out
 * of reach, the screen stays awake, and the socket keeps listening even
 * while the window is in the background.
 */
export function useWallSurface(ready: boolean, surface: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!ready) return;
    const overflow = document.body.style.overflow;
    const shell = document.querySelector<HTMLElement>(".app-ambient");
    const inert = shell?.inert ?? false;
    if (shell) shell.inert = true;
    document.body.style.overflow = "hidden";
    surface.current?.focus({ preventScroll: true });
    window.dispatchEvent(new CustomEvent("chapl:presentation", { detail: true }));
    return () => {
      document.body.style.overflow = overflow;
      if (shell) shell.inert = inert;
      window.dispatchEvent(new CustomEvent("chapl:presentation", { detail: false }));
    };
  }, [ready, surface]);

  useEffect(() => {
    if (!("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let over = false;
    // A lock is dropped whenever the window is hidden, so ask again on return.
    const hold = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock.request("screen").then((l) => { if (over) void l.release(); else lock = l; }).catch(() => {});
    };
    hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      over = true;
      document.removeEventListener("visibilitychange", hold);
      lock?.release().catch(() => {});
    };
  }, []);
}
