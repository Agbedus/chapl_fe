"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { X } from "lucide-react";

/** A service a member can check in to, as the layout read it. */
export type PromptService = { id: string; label: string };

const KEY = "chaplLivePromptSeen";
const CHANGED = "chapl:live-prompt";

function subscribe(changed: () => void) {
  window.addEventListener("storage", changed);
  window.addEventListener(CHANGED, changed);
  return () => {
    window.removeEventListener("storage", changed);
    window.removeEventListener(CHANGED, changed);
  };
}
// The raw string is the snapshot, so it is stable between changes.
function readSeen(): string {
  try {
    return window.sessionStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}
// The server cannot know what was dismissed: it shows nothing, and the
// card arrives once the browser has looked.
const SERVER = "*";

function markSeen(id: string) {
  try {
    const seen = new Set(readSeen().split(",").filter(Boolean));
    seen.add(id);
    window.sessionStorage.setItem(KEY, [...seen].join(","));
  } catch {
    /* private mode: it stays dismissed until the next render, which is enough */
  }
  window.dispatchEvent(new Event(CHANGED));
}

/**
 * Live now, wherever a member is in the app.
 *
 * The notification says a service has opened; this is the way into it,
 * popping up over whatever page they are on rather than waiting on the
 * dashboard for them to find it. The layout reads the services they can
 * check in to; the top-bar button re-reads the page on `service.opened`,
 * so a service opening mid-visit brings this up within a moment. It stays
 * away once they are checked in, after Not now (for that service, this
 * tab session), and on Live service itself, where the check-in already is.
 */
export function LiveServicePrompt({ services }: { services: PromptService[] }) {
  const pathname = usePathname();
  const seen = useSyncExternalStore(subscribe, readSeen, () => SERVER);
  if (seen === SERVER || pathname === "/app/live" || pathname.startsWith("/app/live/")) return null;
  const dismissed = new Set(seen.split(",").filter(Boolean));
  const service = services.find((s) => !dismissed.has(s.id));
  if (!service) return null;

  return (
    <aside className="live-prompt" role="dialog" aria-labelledby="live-prompt-title" aria-describedby="live-prompt-what">
      <button type="button" className="live-prompt-close" onClick={() => markSeen(service.id)} aria-label="Not now">
        <X className="h-4 w-4" aria-hidden />
      </button>
      <p className="live-prompt-kicker">
        <span className="live-link-dot" aria-hidden /> Live now
      </p>
      <p id="live-prompt-title" className="live-prompt-title">The service has started</p>
      <p id="live-prompt-what" className="live-prompt-what">{service.label}</p>
      <div className="live-prompt-actions">
        <Link href="/app/live" className="btn btn-sm live-prompt-go" onClick={() => markSeen(service.id)}>
          Check in
        </Link>
        <button type="button" className="btn btn-sm btn-quiet" onClick={() => markSeen(service.id)}>
          Not now
        </button>
      </div>
    </aside>
  );
}
