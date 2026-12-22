"use client";

/**
 * Cookie consent: the banner, the settings, and the gates that keep a
 * third party off the page until somebody says yes.
 *
 * The banner appears once, after the page has painted, and never again
 * once a choice is made (for twelve months, or until `CONSENT_VERSION`
 * changes). Accept all and Reject all are the same size and weight side
 * by side, because a "no" made harder to find than a "yes" is not
 * consent. Choose opens the settings, which anybody can reopen later
 * from any footer or their account (`CookieSettingsButton`).
 *
 * The record is read as an external store (`useSyncExternalStore`) from
 * the cookie, else local storage, and saved to both. A browser sending
 * Global Privacy Control is answered without asking: both purposes off,
 * marked as the browser's choice, changeable in the settings.
 *
 * It sits under the presentation screen (z-index), and is hidden there
 * outright, because a projector should never show a cookie banner to a
 * congregation.
 */

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { MapPinned, Play } from "lucide-react";

import {
  CONSENT_COOKIE, CONSENT_MAX_AGE, CONSENT_STORAGE, CONSENT_VERSION,
  allows, parseConsent, serializeConsent, type Consent, type Purpose,
} from "@/lib/consent";

const CHANGED = "chapl:consent";
const OPEN = "chapl:consent-open";
/** The server cannot know; a page that read the cookie passes it in. */
const UNKNOWN = "\u0000";

function readCookie(): string {
  const prefix = `${CONSENT_COOKIE}=`;
  const hit = document.cookie.split("; ").find((c) => c.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : "";
}

function readStorage(): string {
  try {
    return localStorage.getItem(CONSENT_STORAGE) ?? "";
  } catch {
    return "";
  }
}

/** The raw record, cookie first: a string, so the snapshot is stable. */
function read(): string {
  const cookie = readCookie();
  if (parseConsent(cookie)) return cookie;
  const stored = readStorage();
  return parseConsent(stored) ? stored : "";
}

function subscribe(changed: () => void) {
  window.addEventListener(CHANGED, changed);
  window.addEventListener("storage", changed);
  return () => {
    window.removeEventListener(CHANGED, changed);
    window.removeEventListener("storage", changed);
  };
}

function write(raw: string) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${raw}; Path=/; Max-Age=${CONSENT_MAX_AGE}; SameSite=Lax${secure}`;
  try {
    localStorage.setItem(CONSENT_STORAGE, raw);
  } catch {
    // Private windows may refuse storage; the cookie still holds it.
  }
}

export function saveConsent(choice: Pick<Consent, "video" | "maps"> & { gpc?: boolean }) {
  const consent: Consent = {
    v: CONSENT_VERSION,
    video: choice.video,
    maps: choice.maps,
    at: new Date().toISOString(),
    ...(choice.gpc ? { gpc: true } : {}),
  };
  write(serializeConsent(consent));
  window.dispatchEvent(new Event(CHANGED));
}

/**
 * The visitor's choice. `known` is false on the server and in the first
 * paint unless a server page passed the cookie it read as `initial`.
 */
export function useConsent(initial?: string): { known: boolean; consent: Consent | null } {
  const raw = useSyncExternalStore(subscribe, read, () => (initial === undefined ? UNKNOWN : initial));
  if (raw === UNKNOWN) return { known: false, consent: null };
  return { known: true, consent: parseConsent(raw) };
}

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN));
}

/** Reopens the settings from anywhere: footers, the account page. */
export function CookieSettingsButton({
  className,
  children = "Cookie settings",
}: {
  className?: string;
  children?: ReactNode;
}) {
  return (
    <button type="button" className={className} onClick={openCookieSettings}>
      {children}
    </button>
  );
}

const PURPOSES: { id: Purpose; name: string; who: string; what: string }[] = [
  {
    id: "video",
    name: "Sermon videos",
    who: "YouTube (Google)",
    what: "Plays sermons in YouTube's privacy-enhanced player. Google sees your address and may store data on your device once a video plays.",
  },
  {
    id: "maps",
    name: "Maps",
    who: "OpenFreeMap",
    what: "Draws the map of where each branch meets. The map service sees your address when it sends the tiles; it sets no cookies.",
  },
];

/** The banner and the settings dialog, mounted once in the root layout. */
export function ConsentBanner() {
  const { known, consent } = useConsent();
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  // A browser asking not to be tracked is answered, not asked again; and a
  // record that survived in only one of its two homes is put back in both.
  useEffect(() => {
    if (!known) return;
    if (!consent) {
      const gpc = (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl;
      if (gpc) saveConsent({ video: false, maps: false, gpc: true });
      return;
    }
    const raw = read();
    if (readCookie() !== raw || readStorage() !== raw) write(raw);
  }, [known, consent]);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN, show);
    return () => window.removeEventListener(OPEN, show);
  }, []);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open && !node.open) node.showModal();
    if (!open && node.open) node.close();
  }, [open]);

  const choose = (video: boolean, maps: boolean) => {
    saveConsent({ video, maps });
    setOpen(false);
  };

  return (
    <>
      {known && !consent && !open && (
        <section className="consent" role="region" aria-labelledby="consent-title">
          <div className="consent-copy">
            <p className="eyebrow text-cobalt">Cookies</p>
            <h2 id="consent-title" className="consent-title">
              Two things need your yes<span className="stop stop-sm" aria-hidden />
            </h2>
            <p className="consent-text">
              This site keeps only what it needs to work: your sign-in and your settings. Sermon
              videos and branch maps come from other services, YouTube and OpenFreeMap, and load
              only if you allow them.{" "}
              <Link href="/privacy#cookies" className="consent-link">How we use cookies</Link>
            </p>
          </div>
          <div className="consent-actions">
            <button type="button" className="btn btn-quiet btn-sm consent-choice" onClick={() => choose(false, false)}>
              Reject all
            </button>
            <button type="button" className="btn btn-quiet btn-sm consent-choice" onClick={() => choose(true, true)}>
              Accept all
            </button>
            <button type="button" className="consent-more" onClick={() => setOpen(true)}>
              Choose
            </button>
          </div>
        </section>
      )}
      <dialog
        ref={dialog}
        className="consent-dialog"
        aria-labelledby="consent-settings-title"
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
      >
        {open && <ConsentSettings consent={consent} onSave={choose} onClose={() => setOpen(false)} />}
      </dialog>
    </>
  );
}

function ConsentSettings({
  consent,
  onSave,
  onClose,
}: {
  consent: Consent | null;
  onSave: (video: boolean, maps: boolean) => void;
  onClose: () => void;
}) {
  const [picked, setPicked] = useState({ video: allows(consent, "video"), maps: allows(consent, "maps") });

  return (
    <div className="consent-settings">
      <header className="consent-settings-head">
        <p className="eyebrow text-cobalt">Cookie settings</p>
        <h2 id="consent-settings-title" className="consent-title">
          What this site may load<span className="stop stop-sm" aria-hidden />
        </h2>
        {consent?.gpc && (
          <p className="consent-text">
            Your browser sent Global Privacy Control, so both of these were turned off for you. You
            can still turn either on.
          </p>
        )}
      </header>
      <ul className="consent-rows">
        <li className="consent-row">
          <div>
            <p className="consent-row-name">
              Necessary <span className="consent-row-who">always on</span>
            </p>
            <p className="consent-row-what">
              Keeps you signed in, remembers your church, your theme and this choice. Nothing is
              shared, and the site does not work without it.
            </p>
          </div>
          <button type="button" role="switch" aria-checked="true" aria-label="Necessary, always on" className="deck-switch" disabled>
            <span />
          </button>
        </li>
        {PURPOSES.map((p) => (
          <li key={p.id} className="consent-row">
            <div>
              <p className="consent-row-name">
                {p.name} <span className="consent-row-who">{p.who}</span>
              </p>
              <p className="consent-row-what">{p.what}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={picked[p.id]}
              aria-label={p.name}
              className="deck-switch"
              onClick={() => setPicked((now) => ({ ...now, [p.id]: !now[p.id] }))}
            >
              <span />
            </button>
          </li>
        ))}
      </ul>
      <p className="consent-note">
        No advertising or analytics, ever. Your choice is kept on this device for a year.{" "}
        <Link href="/privacy#cookies" className="consent-link" onClick={onClose}>Privacy policy</Link>
      </p>
      <footer className="consent-settings-foot">
        <button type="button" className="btn btn-quiet btn-sm" onClick={() => onSave(false, false)}>
          Reject all
        </button>
        <button type="button" className="btn btn-quiet btn-sm" onClick={() => onSave(true, true)}>
          Accept all
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => onSave(picked.video, picked.maps)}>
          Save choices
        </button>
      </footer>
    </div>
  );
}

/**
 * A sermon video, or until videos are allowed, a stand-in that loads
 * nothing from YouTube: the play button plays this one video, and
 * "Allow videos" keeps the yes for the rest.
 */
export function VideoEmbed({ videoId, title, initial }: { videoId: string; title: string; initial?: string }) {
  const { consent } = useConsent(initial);
  const [once, setOnce] = useState(false);
  if (once || allows(consent, "video")) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}${once ? "?autoplay=1" : ""}`}
        title={title}
        className="h-full w-full"
        allow={`encrypted-media; picture-in-picture; fullscreen${once ? "; autoplay" : ""}`}
        loading="lazy"
      />
    );
  }
  return (
    <div className="consent-gate">
      <button type="button" className="consent-gate-play" onClick={() => setOnce(true)} aria-label={`Play ${title}`}>
        <Play className="h-5 w-5" aria-hidden />
      </button>
      <p className="consent-gate-text">
        Plays from YouTube, which may store data on your device.{" "}
        <button type="button" className="consent-link" onClick={() => saveConsent({ video: true, maps: allows(consent, "maps") })}>
          Allow videos
        </button>
      </p>
    </div>
  );
}

/**
 * The branch map's switch. Until maps are allowed the dot field drawn on
 * the server is the map, with one button to load the real one.
 */
export function MapGate({ initial, children, fallback }: { initial?: string; children: ReactNode; fallback: ReactNode }) {
  const { consent } = useConsent(initial);
  if (allows(consent, "maps")) return <>{children}</>;
  return (
    <div className="church-map">
      <div className="church-map-fallback">{fallback}</div>
      <button
        type="button"
        className="btn btn-quiet btn-sm consent-map-button"
        onClick={() => saveConsent({ video: allows(consent, "video"), maps: true })}
      >
        <MapPinned className="h-3.5 w-3.5" aria-hidden /> Show the map
      </button>
    </div>
  );
}
