"use client";

import { ChevronLeft, ChevronRight, Maximize2, Minimize2, MonitorPlay, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { lookUpScripture, type Passage } from "@/app/actions/scripture";
import {
  eventWhen, SlideCanvas, twelve,
  type DeckBirthday, type DeckData, type DeckEvent, type DeckGiving, type DeckNextService, type DeckNotice, type Kind, type Live, type Slide, type Song, type TextSlide,
} from "@/components/deck-slides";
import { DeckScreen } from "@/components/deck-screen";
import { useWallSurface } from "@/components/wall-surface";
import { sendDeck, stageOf, type DeckEdit, type DeckMedia, type DeckMessage, type DeckNow, type DeckRow, type DeckRun, type DeckSignal, type DeckStage } from "@/lib/deck";
import { DEFAULT_STYLE, presentationStyle, type PresentationStyle } from "@/lib/presentation";

export type { DeckBirthday, DeckEvent, DeckGiving, DeckNextService, DeckNotice };

/** The moments most services have, one press each. */
export const MOMENTS = ["Let us pray", "Worship", "Offering", "Testimonies"];

/* ------------------------------------------------------------------ */
/* the deck's settings: on this device, read as an external store      */
/* ------------------------------------------------------------------ */

/*
 * A coarse clock, read as an external store so render stays pure: the run
 * of service asks it whether the countdown has reached zero, and the
 * answer only needs to be right within a few seconds.
 */
const CLOCK_STEP = 5000;
const clockTick = () => Math.floor(Date.now() / CLOCK_STEP);
const clockTickServer = () => 0;
function subscribeClock(changed: () => void) {
  const timer = window.setInterval(changed, CLOCK_STEP);
  return () => window.clearInterval(timer);
}

/** Whether today's `start` ("HH:MM") has come, at clock tick `tick`. */
function startPassed(start: string, tick: number): boolean {
  if (!tick) return false;
  const [h, m] = start.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return false;
  const now = new Date(tick * CLOCK_STEP);
  return now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds() >= h * 3600 + m * 60;
}

const subscribeMounted = () => () => {};

const clientMounted = () => true;
const serverMounted = () => false;

/** Mobile devices are controllers, never presentation receivers. */
export function desktopOutputAvailable() {
  return !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) &&
    !window.matchMedia("(pointer: coarse)").matches;
}
function subscribeOutputDevice(changed: () => void) {
  const pointer = window.matchMedia("(pointer: coarse)");
  pointer.addEventListener("change", changed);
  return () => pointer.removeEventListener("change", changed);
}


/*
 * This tab's screen. Outside React because it has to outlive a move from
 * Live service to the control deck: the audience window opened on one is
 * still this tab's window on the other.
 */
const tabScreen: { id: string; output: Window | null } = { id: "", output: null };
/** Whether `id` is this very tab, with no audience window standing in for it. */
export const isThisTab = (id: string) => id === tabScreen.id && (!tabScreen.output || tabScreen.output.closed);

const KEY = "chaplDeck";
const CHANGED = "chapl:deck";
type Settings = { scope: string; lastSlide: string | null; order: string[]; off: string[]; start: string; passages: Passage[]; songs: Song[]; texts: TextSlide[]; media: MediaItem[]; appearance: PresentationStyle; edits: Record<string, { title: string; subtitle: string }>;
  /** The operator's own notes, by slide. They never reach the wall. */
  notes: Record<string, string>;
  /** The talk's clock. Kept with the deck so the audience window and the operator's tab agree. */
  timer: DeckNow["timer"] | null;
};
type MediaItem = { id: string; title: string } & DeckMedia;
// `start` is empty until somebody chooses one: until then the countdown
// follows the day's next event (`defaultStart`), else 10 am.
const DEFAULTS: Settings = { scope: "default", lastSlide: null, order: [], off: [], start: "", passages: [], songs: [], texts: [], media: [], appearance: DEFAULT_STYLE, edits: {}, notes: {}, timer: null };

// The raw string is the snapshot (a stable value), parsed once per change.
function readRaw(scope = "default"): string {
  try {
    return window.localStorage.getItem(`${KEY}:${scope}`) ?? window.localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}
function subscribe(changed: () => void) {
  window.addEventListener(CHANGED, changed);
  window.addEventListener("storage", changed);
  return () => {
    window.removeEventListener(CHANGED, changed);
    window.removeEventListener("storage", changed);
  };
}
function parse(raw: string, scope = "default"): Settings {
  try {
    const v = JSON.parse(raw) as Partial<Settings>;
    return {
      scope,
      lastSlide: typeof v.lastSlide === "string" ? v.lastSlide : null,
      order: Array.isArray(v.order) ? v.order.filter((id): id is string => typeof id === "string") : [],
      off: Array.isArray(v.off) ? v.off : [],
      start: typeof v.start === "string" ? v.start : DEFAULTS.start,
      passages: Array.isArray(v.passages) ? v.passages : [],
      songs: Array.isArray(v.songs) ? v.songs : [],
      texts: Array.isArray(v.texts) ? v.texts.filter((t): t is TextSlide => typeof t?.id === "string" && typeof t?.title === "string").map((t) => ({ ...t, body: typeof t.body === "string" ? t.body : "" })) : [],
      media: Array.isArray(v.media) ? v.media.filter((m) => typeof m?.id === "string" && /^https?:\/\//.test(m.url ?? "")) : [],
      notes: v.notes && typeof v.notes === "object" ? v.notes : {},
      timer: v.timer && typeof v.timer.since === "number" && typeof v.timer.minutes === "number" ? v.timer : null,
      appearance: presentationStyle(v.appearance),
      edits: v.edits && typeof v.edits === "object" ? v.edits : {},
    };
  } catch {
    return { ...DEFAULTS, scope };
  }
}
function save(next: Settings) {
  try {
    window.localStorage.setItem(`${KEY}:${next.scope}`, JSON.stringify(next));
  } catch {
    /* private mode: the deck still runs, it just does not remember */
  }
  window.dispatchEvent(new Event(CHANGED));
}
const useSettings = (scope = "default") => {
  const read = useCallback(() => readRaw(scope), [scope]);
  const raw = useSyncExternalStore(subscribe, read, () => "");
  return useMemo(() => parse(raw, scope), [raw, scope]);
};

/*
 * What outlasts one service, kept on this computer for the church: the
 * runs it saved to use again, and whether birthdays show initials. The
 * second is a promise to people, so a new Sunday must not forget it.
 */
type SavedRun = { id: string; title: string; run: Partial<Settings> };
type Shared = { runs: SavedRun[]; initials: boolean };
const sharedKey = (scope: string) => `chaplRuns:${scope.split(":")[0]}`;
function parseShared(raw: string): Shared {
  try {
    const v = JSON.parse(raw) as Partial<Shared>;
    return { runs: Array.isArray(v.runs) ? v.runs.filter((r) => typeof r?.id === "string" && typeof r.title === "string") : [], initials: v.initials === true };
  } catch {
    return { runs: [], initials: false };
  }
}
function readShared(scope: string): string {
  try { return window.localStorage.getItem(sharedKey(scope)) ?? ""; } catch { return ""; }
}
function saveShared(scope: string, next: Shared) {
  try { window.localStorage.setItem(sharedKey(scope), JSON.stringify(next)); } catch { /* private mode */ }
  window.dispatchEvent(new Event(CHANGED));
}
const useShared = (scope: string) => {
  const read = useCallback(() => readShared(scope), [scope]);
  const raw = useSyncExternalStore(subscribe, read, () => "");
  return useMemo(() => parseShared(raw), [raw]);
};
/** What a saved run keeps: the shape of a service, not this one's readings or words. */
const reusable = ({ order, off, start, texts, songs, media, appearance, notes }: Settings): Partial<Settings> => ({ order, off, start, texts, songs, media, appearance, notes });

/** A short name for a run, so two ends can tell whether they hold the same one. */
function nameOf(text: string): string {
  let a = 5381, b = 52711;
  for (let i = 0; i < text.length; i++) { a = (a * 33) ^ text.charCodeAt(i); b = (b * 31) ^ text.charCodeAt(i); }
  return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`;
}

/** What plays by itself before a service. */
const LOOPS: Kind[] = ["welcome", "countdown", "notice", "events", "birthdays"];

/* ------------------------------------------------------------------ */
/* the header's presentation controls                                 */
/* ------------------------------------------------------------------ */

/** Present: the deck answers it. */
export function PresentButton() {
  return (
    <button
      type="button"
      className="btn btn-sm live-present"
      onClick={() => window.dispatchEvent(new CustomEvent("chapl:present", { detail: { from: null } }))}
    >
      <MonitorPlay className="h-3.5 w-3.5" aria-hidden />
      Present
    </button>
  );
}

function RemoteControlIcon({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="7" y="2" width="10" height="20" rx="3" />
    <circle cx="12" cy="6" r="1" /><circle cx="12" cy="13" r="3" />
    <path d="M12 10v6m-3-3h6m-5 6h.01M14 19h.01" />
  </svg>;
}

/** The control deck: moving the slides and everything about them, on one page. */
export function ControlDeckLink({ session }: { session?: string }) {
  return (
    <Link href={controlDeckHref(session)} className="btn btn-quiet btn-sm">
      <RemoteControlIcon className="h-3.5 w-3.5" />
      Control deck
    </Link>
  );
}
const controlDeckHref = (session?: string) => `/app/live/remote${session ? `?session=${encodeURIComponent(session)}` : ""}`;


/** Quarter hours from 6 am to 9:45 pm, for the countdown's start. */
export const STARTS = Array.from({ length: 64 }, (_, i) => {
  const minutes = 6 * 60 + i * 15;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return { value: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`, label: twelve(h, m) };
});

/* ------------------------------------------------------------------ */
/* building the slides                                                 */
/* ------------------------------------------------------------------ */

/** A passage, a few verses a screen: no more than three, or about forty words. */
function passageSlides(p: Passage): Slide[] {
  const pages: Passage["verses"][] = [];
  let page: Passage["verses"] = [];
  let words = 0;
  for (const v of p.verses) {
    const w = v.text.split(" ").length;
    if (page.length && (page.length >= 3 || words + w > 42)) {
      pages.push(page);
      page = [];
      words = 0;
    }
    page.push(v);
    words += w;
  }
  if (page.length) pages.push(page);
  return pages.map((verses, i) => ({
    id: `scr:${p.reference}:${i}`,
    kind: "scripture",
    title: p.reference,
    summary: pages.length > 1 ? `Scripture · ${i + 1} of ${pages.length}` : "Scripture",
    heading: p.reference,
    lines: verses.map((v) => ({ n: v.verse, text: v.text })),
    removes: { type: "passage", key: p.reference },
  }));
}

/** A song, a verse a screen: verses are separated by a blank line. */
function songSlides(song: Song): Slide[] {
  const stanzas = song.lyrics
    .split(/\n\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  return stanzas.map((stanza, i) => ({
    id: `song:${song.id}:${i}`,
    kind: "song",
    title: song.title,
    summary: `Song · ${i + 1} of ${stanzas.length}`,
    heading: i === 0 ? song.title : undefined,
    lines: stanza.split("\n").map((text) => ({ text: text.trim() })),
    removes: { type: "song", key: song.id },
  }));
}

/**
 * The run in the operator's order. A slide that order has never heard of
 * (a question just asked, a notice just posted) goes after whatever it
 * naturally follows, not to the end, where it would come after goodbye.
 */
function inOrder(slides: Slide[], order: string[]): Slide[] {
  const position = new Map(order.map((id, i) => [id, i]));
  const run = slides.filter((s) => position.has(s.id)).sort((a, b) => position.get(a.id)! - position.get(b.id)!);
  slides.forEach((slide, i) => {
    if (position.has(slide.id)) return;
    const before = i ? run.findIndex((s) => s.id === slides[i - 1].id) : -1;
    run.splice(before + 1, 0, slide);
  });
  return run;
}

/** Take out what `what` names: a reading, a song or a title slide. */
function without(settings: Settings, what: NonNullable<Slide["removes"]>): Settings {
  if (what.type === "passage") return { ...settings, passages: settings.passages.filter((p) => p.reference !== what.key) };
  if (what.type === "song") return { ...settings, songs: settings.songs.filter((s) => s.id !== what.key) };
  if (what.type === "media") return { ...settings, media: settings.media.filter((m) => m.id !== what.key) };
  return { ...settings, texts: settings.texts.filter((t) => t.id !== what.key) };
}

/**
 * One change to the run. Something added goes straight after `current`
 * (the slide on the wall), past the rest of its own song or reading, or
 * before the send-off while nothing is showing.
 */
function edited(settings: Settings, edit: DeckEdit, run: Slide[], current: string | null, passage?: Passage | null): Settings {
  const place = (next: Settings, added: string[]): Settings => {
    const rest = run.filter((s) => !added.includes(s.id));
    let at = current ? rest.findIndex((s) => s.id === current) : -1;
    const group = rest[at]?.removes?.key;
    while (group && rest[at + 1]?.removes?.key === group) at += 1;
    const to = at >= 0 ? at + 1 : Math.max(0, rest.findIndex((s) => s.id === "closing"));
    const ids = rest.map((s) => s.id);
    return { ...next, order: [...ids.slice(0, to), ...added, ...ids.slice(to)] };
  };
  switch (edit.op) {
    case "order":
      return { ...settings, order: edit.ids };
    case "toggle":
      return { ...settings, off: [...settings.off.filter((id) => id !== edit.id), ...(edit.on ? [] : [edit.id])] };
    case "remove": {
      const what = run.find((s) => s.id === edit.id)?.removes;
      return what ? without(settings, what) : settings;
    }
    case "start":
      return { ...settings, start: edit.start };
    case "text": {
      const text = { id: crypto.randomUUID().slice(0, 8), title: edit.title.trim(), body: (edit.body ?? "").trim() };
      return text.title ? place({ ...settings, texts: [...settings.texts, text] }, [`text:${text.id}`]) : settings;
    }
    case "song": {
      const song = { id: crypto.randomUUID().slice(0, 8), title: edit.title.trim(), lyrics: (edit.body ?? "").trim() };
      return song.title && song.lyrics ? place({ ...settings, songs: [...settings.songs, song] }, songSlides(song).map((s) => s.id)) : settings;
    }
    case "reading":
      return passage
        ? place({ ...settings, passages: [...settings.passages.filter((p) => p.reference !== passage.reference), passage] }, passageSlides(passage).map((s) => s.id))
        : settings;
    case "media": {
      if (!/^https?:\/\//.test(edit.media.url)) return settings;
      const item = { id: crypto.randomUUID().slice(0, 8), title: edit.title.trim() || (edit.media.kind === "image" ? "Picture" : "Video"), kind: edit.media.kind, url: edit.media.url };
      return place({ ...settings, media: [...settings.media, item] }, [`media:${item.id}`]);
    }
    case "note": {
      const notes = { ...settings.notes };
      if (edit.body.trim()) notes[edit.id] = edit.body.trim().slice(0, 1000);
      else delete notes[edit.id];
      return { ...settings, notes };
    }
    case "timer":
      return { ...settings, timer: edit.on ? { since: settings.timer?.since ?? Date.now(), minutes: edit.minutes } : null };
    default:
      return settings;
  }
}

/* ------------------------------------------------------------------ */
/* the deck                                                            */
/* ------------------------------------------------------------------ */

/**
 * The run of service, and the screen it drives.
 *
 * Every slide the service can put on the screen at the front, in the
 * order they are shown: Welcome, a countdown to the start, the check-in
 * code, the room filling, New here? (the code again), today's message, the readings (KJV, looked up by reference),
 * the songs (lyrics as typed, a verse a screen), each question asked;
 * then each notice on a slide of its own, what is coming up, this week's
 * birthdays (faces), how to give, and a closing send-off with
 * the next service. The run lives in a drawer opened from the control room,
 * so it is not across the top of the page while the service runs; its
 * settings are kept on this device.
 *
 * Presenting is full screen in the same browser, and the page's live
 * refresh keeps the figures moving under a slide that stays put. A phone
 * signed in as the same leader drives it from `/app/live/remote`: its
 * commands come in as `deck.*` live messages on the leader's own channel,
 * and the screen answers with where it is.
 *
 * Something new for the screen is a new kind of slide: an entry in
 * `slides` and a component at the bottom of this file.
 */
export function ServiceDeck({
  audience = false, initialSlide = 0, scopeKey, receiverId,
  church,
  live,
  notices,
  events,
  birthdays = [],
  giving = null,
  nextService = null,
  defaultStart,
}: {
  church: string;
  live: Live | null;
  notices: DeckNotice[];
  events: DeckEvent[];
  /** Who has a birthday this week. */
  birthdays?: DeckBirthday[];
  giving?: DeckGiving | null;
  nextService?: DeckNextService | null;
  audience?: boolean; initialSlide?: number; scopeKey: string; receiverId?: string;
  /** "HH:MM" of today's next event, for a countdown nobody has set. */
  defaultStart?: string;
}) {
  const stored = useSettings(scopeKey);
  // The service behind the deck: its screens and remotes share its channel.
  const sessionId = live?.session_id;
  const shared = useShared(scopeKey);
  const settings = useMemo(
    () => (stored.start ? stored : { ...stored, start: defaultStart ?? "10:00" }),
    [stored, defaultStart],
  );
  const desktopOutput = useSyncExternalStore(subscribeOutputDevice, desktopOutputAvailable, serverMounted);

  useEffect(() => {
    if (!desktopOutput) return;
    window.dispatchEvent(new CustomEvent("chapl:receiver", { detail: true }));
    return () => { window.dispatchEvent(new CustomEvent("chapl:receiver", { detail: false })); };
  }, [desktopOutput]);

  const prompts = useMemo(() => {
    const all = live?.prompts ?? (live?.prompt ? [live.prompt] : []);
    return [...all].sort((a, b) => Number(b.is_open) - Number(a.is_open) || b.created_at.localeCompare(a.created_at));
  }, [live]);

  // The snapshot is the answer itself, so the deck re-renders once, when
  // the countdown runs out, not on every tick of the clock.
  const countdownOver = useSyncExternalStore(
    subscribeClock,
    () => startPassed(settings.start, clockTick()),
    () => startPassed(settings.start, clockTickServer()),
  );

  const slides: Slide[] = useMemo(
    () => [
      { id: "welcome", kind: "welcome", title: "Welcome", summary: church },
      // At zero the countdown has said what it had to: it leaves the run,
      // and a screen showing it moves on to what came after it.
      ...(countdownOver
        ? []
        : [{ id: "countdown", kind: "countdown" as const, title: "Countdown", summary: `To ${STARTS.find((s) => s.value === settings.start)?.label ?? settings.start}` }]),
      ...(live
        ? [
            { id: "code", kind: "code" as const, title: "Check-in code", summary: live.is_open && live.code ? live.code.toUpperCase() : "Check-in closed" },
            { id: "room", kind: "room" as const, title: "The room", summary: `${live.present ?? 0}${live.expected ? ` of ${live.expected}` : ""} here` },
          ]
        : []),
      { id: "newhere", kind: "newhere" as const, title: "New here?", summary: live?.is_open && live.code ? `Code ${live.code.toUpperCase()}` : "Welcome" },
      ...(live?.sermon ? [{ id: "message", kind: "message" as const, title: "Today’s message", summary: live.sermon.title }] : []),
      ...settings.passages.flatMap(passageSlides),
      ...settings.songs.flatMap(songSlides),
      ...settings.texts.map((t) => ({ id: `text:${t.id}`, kind: "text" as const, title: t.title, summary: t.body || "Title slide", body: t.body, removes: { type: "text" as const, key: t.id } })),
      ...settings.media.map((m) => ({ id: `media:${m.id}`, kind: m.kind === "image" ? ("image" as const) : ("video" as const), title: m.title, summary: m.kind === "image" ? "Picture" : "Video", media: { kind: m.kind, url: m.url }, removes: { type: "media" as const, key: m.id } })),
      // A question closed with nobody answering has nothing to show the room.
      ...prompts.filter((p) => p.is_open || p.options.some((o) => (o.count ?? 0) > 0)).map((p) => ({ id: `q:${p.id}`, kind: "question" as const, title: p.question, summary: p.is_open ? "Question · open" : "Question · results", prompt: p })),
      // Each notice is a slide of its own, pinned first, so none is cut to
      // fit beside another.
      ...notices.map((n) => ({ id: `notice:${n.id}`, kind: "notice" as const, title: n.title, summary: n.pinned ? "Notice · pinned" : "Notice", notice: n })),
      ...(events.length ? [{ id: "events", kind: "events" as const, title: "Coming up", summary: `${events.length} in the next two weeks` }] : []),
      ...(birthdays.length ? [{ id: "birthdays", kind: "birthdays" as const, title: "Birthdays this week", summary: birthdays.slice(0, 3).map((b) => b.name).join(", ") + (birthdays.length > 3 ? ` and ${birthdays.length - 3} more` : "") }] : []),
      ...(giving ? [{ id: "giving", kind: "giving" as const, title: "Giving", summary: [giving.phone, giving.website, giving.email].filter(Boolean)[0] ?? "" }] : []),
      { id: "closing", kind: "closing" as const, title: "Go in peace", summary: nextService ? `Next: ${nextService.title}, ${eventWhen(nextService.startsAt, false)}` : "Send-off" },
    ],
    [church, live, prompts, settings.start, countdownOver, settings.passages, settings.songs, settings.texts, settings.media, notices, events.length, birthdays, giving, nextService],
  );
  const orderedSlides = useMemo(() => inOrder(slides, settings.order), [slides, settings.order]);
  const shown = useMemo(() => orderedSlides.filter(s => !settings.off.includes(s.id)), [orderedSlides, settings.off]);

  const [presenting, setPresenting] = useState(audience);
  const [localOutput, setLocalOutput] = useState(false);
  const router = useRouter();
  const transportReady = useRef(false);
  const lastReport = useRef("");
  const lastReportAt = useRef(-Infinity);
  const lastRun = useRef("");
  const undoHistory = useRef<Settings[]>([]);
  const [undoCount, setUndoCount] = useState(0);
  const [screenName, setScreenName] = useState("Presentation screen");
  const [index, setIndex] = useState(initialSlide);
  const [blank, setBlank] = useState(false);
  const [step, setStep] = useState<1 | -1>(1);
  // An edit to the run must not change what is on the wall: after one, the
  // screen holds on to the slide itself until somebody moves it.
  const [held, setHeld] = useState<string | null>(null);
  const heldAt = held ? shown.findIndex((s) => s.id === held) : -1;
  const at = heldAt >= 0 ? heldAt : Math.min(index, Math.max(0, shown.length - 1));

  const [message, setMessage] = useState<{ text: string; seconds: number } | null>(null);
  const [loop, setLoop] = useState<{ seconds: number; untilStart: boolean } | null>(null);
  const [playing, setPlaying] = useState(false);

  const go = useCallback(
    (n: number) => {
      const next = Math.max(0, Math.min(shown.length - 1, n));
      setStep(next >= at ? 1 : -1);
      setIndex(next);
      setHeld(null);
      setBlank(false);
      // Somebody took over: the loop is done, and so is a video left behind.
      setLoop(null);
      setPlaying(false);
    },
    [shown.length, at],
  );

  const present = useCallback(
    (from: string | number | null, full = true) => {
      const start = typeof from === "number" ? from : shown.findIndex((s) => s.id === (from ?? settings.lastSlide ?? "welcome"));
      // Everything after this is done from the control deck.
      const toDeck = () => { if (!window.location.pathname.startsWith("/app/live/remote")) router.push(controlDeckHref(sessionId)); };
      if (!desktopOutputAvailable()) {
        toDeck();
        return;
      }
      if (!audience && !localOutput) {
        const outputParams = new URLSearchParams(window.location.search);
        outputParams.set("screen", "audience");
        outputParams.set("slide", String(Math.max(0, start)));
        if (tabScreen.id) outputParams.set("receiver", tabScreen.id);
        const output = window.open(`/app/live?${outputParams}`, "chapl-audience", "popup,width=1280,height=800");
        tabScreen.output = output;
        if (!output) window.dispatchEvent(new CustomEvent("chapl:output-blocked"));
        toDeck();
        return;
      }
      setIndex(Math.max(0, Math.min(shown.length - 1, start)));
      setHeld(null);
      setStep(1);
      setBlank(false);
      setPresenting(true);
      if (full) document.documentElement.requestFullscreen?.().catch(() => {});
    },
    [shown, audience, localOutput, settings.lastSlide, router, sessionId],
  );

  const end = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    setPresenting(false);
    setLoop(null);
    setPlaying(false);
    setMessage(null);
  }, []);

  useEffect(() => {
    const onPresent = (event: Event) => present((event as CustomEvent<{ from: string | number | null }>).detail?.from ?? null);
    window.addEventListener("chapl:present", onPresent);
    return () => {
      window.removeEventListener("chapl:present", onPresent);
    };
  }, [present]);

  // Before the service: each of the loop's slides in turn, until somebody
  // presses anything or the service begins, which lands on Welcome.
  const loopStops = shown.flatMap((s, i) => (LOOPS.includes(s.kind) ? [i] : [])).join(",");
  const welcomeAt = shown.findIndex((s) => s.id === "welcome");
  useEffect(() => {
    if (!loop || !presenting || blank) return;
    const begun = loop.untilStart && countdownOver;
    const timer = window.setTimeout(() => {
      const stops = loopStops ? loopStops.split(",").map(Number) : [];
      if (begun) setLoop(null);
      const to = begun ? Math.max(0, welcomeAt) : (stops.find((n) => n > at) ?? stops[0] ?? at);
      setStep(1); setIndex(to); setHeld(null);
    }, begun ? 0 : loop.seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [loop, presenting, blank, at, loopStops, welcomeAt, countdownOver]);

  useEffect(() => {
    if (!message?.seconds) return;
    const timer = window.setTimeout(() => setMessage(null), message.seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [message]);

  const nowKey = JSON.stringify({
    ...(message ? { message: message.text } : {}),
    ...(loop ? { loop: loop.seconds } : {}),
    ...(settings.timer ? { timer: settings.timer } : {}),
    ...(playing ? { playing } : {}),
  } satisfies DeckNow);
  const titlesKey = JSON.stringify(shown.map(s => s.title));
  const styleKey = JSON.stringify({ ...settings.appearance, ...settings.edits[shown[at]?.id] });
  const saidOn = (s?: Slide) => s && { ...s, words: settings.edits[s.id] };
  const stageKey = JSON.stringify(sessionId && presenting ? stageOf(saidOn(shown[at]), saidOn(shown[at + 1])) : null);
  const reading = live?.sermon?.scripture_reference ?? undefined;
  const runKey = useMemo(() => {
    const plain = (r: string) => r.toLowerCase().replace(/\s+/g, "");
    // Words travel with their slides so a deck can draw them, up to what
    // one signal carries; a very long run draws its last slides by title.
    const room = { left: 40_000 };
    const run: DeckRun = {
      rows: orderedSlides.slice(0, 200).map((s): DeckRow => {
        const words = settings.edits[s.id];
        const said = {
          ...(s.heading ? { heading: s.heading.slice(0, 160) } : {}),
          ...(s.body ? { body: s.body.slice(0, 300) } : {}),
          ...(s.lines ? { lines: s.lines.slice(0, 60).map((l) => ({ ...l, text: l.text.slice(0, 600) })) } : {}),
          ...(s.media ? { media: s.media } : {}),
          ...(words?.title || words?.subtitle ? { words } : {}),
          ...(settings.notes[s.id] ? { note: settings.notes[s.id] } : {}),
        };
        room.left -= JSON.stringify(said).length;
        return {
          id: s.id, kind: s.kind, title: s.title.slice(0, 160), summary: s.summary.slice(0, 120), on: !settings.off.includes(s.id),
          ...(s.removes && (["text", "media"].includes(s.removes.type) || s.id.endsWith(":0")) ? { removable: true } : {}),
          ...(s.removes ? { group: `${s.removes.type}:${s.removes.key}`.slice(0, 200) } : {}),
          ...(room.left > 0 ? said : {}),
        };
      }),
      start: settings.start,
      ...(shared.initials ? { initials: true } : {}),
      ...(shared.runs.length ? { saved: shared.runs.slice(0, 30).map((r) => ({ id: r.id, title: r.title })) } : {}),
      ...(reading && !settings.passages.some((p) => plain(p.reference) === plain(reading)) ? { reading } : {}),
    };
    return JSON.stringify(run);
  }, [orderedSlides, settings.off, settings.start, settings.passages, settings.edits, settings.notes, shared, reading]);
  const resumeSlide = Math.max(0, shown.findIndex(s => s.id === settings.lastSlide));
  const canResume = settings.lastSlide != null && shown.some(s => s.id === settings.lastSlide);

  // Keep the checkpoint by slide ID, so changing readings does not shift it.
  useEffect(() => {
    const id = shown[at]?.id;
    if (!presenting || !desktopOutput || !id) return;
    const current = parse(readRaw(scopeKey), scopeKey);
    if (current.lastSlide !== id) save({ ...current, lastSlide: id });
  }, [presenting, desktopOutput, shown, at, scopeKey]);

  useEffect(() => {
    if (!desktopOutput) return;
    if (!tabScreen.id) tabScreen.id = receiverId ?? crypto.randomUUID();
    let savedName: string | null = null;
    try { savedName = window.localStorage.getItem("chaplScreenName"); } catch { /* The screen works without storage. */ }
    // Naming is read after mount; announcements still have an ID suffix.
    if (savedName && savedName !== screenName) {
      queueMicrotask(() => setScreenName(savedName));
    }
    const eligible = () => audience || localOutput || !tabScreen.output || tabScreen.output.closed;
    // A screen speaks when asked (a remote's hello) or when what it shows
    // changes. It keeps no heartbeat of its own: the remote's hello is the
    // heartbeat, so a screen with no remote watching sends nothing.
    const runId = nameOf(runKey);
    const report = (action: "screen" | "state" = "screen", force = false, want = false) => {
      if (!eligible()) return;
      let name = screenName;
      try { name = window.localStorage.getItem("chaplScreenName") || name; } catch { /* Use the session name. */ }
      const signal: DeckSignal = { action, sessionId, screenId: tabScreen.id, serviceKey: scopeKey,
        name, presenting, slide: at, blank: blank || !presenting,
        resumeSlide: canResume ? resumeSlide : undefined,
        titles: JSON.parse(titlesKey), style: JSON.parse(styleKey), canUndo: undoCount > 0, runId, run: JSON.parse(runKey) as DeckRun, now: JSON.parse(nowKey) as DeckNow,
        stage: (JSON.parse(stageKey) as DeckStage | null) ?? undefined };
      // The control deck on this same page hears it without the round trip.
      window.dispatchEvent(new CustomEvent<DeckMessage>("chapl:live", { detail: { ...signal, type: `deck.${action}`, session_id: sessionId } }));
      if (!transportReady.current) return;
      // This effect re-runs whenever the page re-renders (a live refresh
      // hands in new slides); only a real change goes on the wire.
      // The run is big and seldom changes, so it goes only when it does, or
      // to a deck that says it has none.
      if (!want && lastRun.current === runId) delete signal.run;
      const key = JSON.stringify({ ...signal, action: undefined, run: undefined });
      // A remote says hello on two channels (its own and the service's),
      // and every remote does; one answer a second covers them all.
      const now = performance.now();
      if (key === lastReport.current && (!force || (!want && now - lastReportAt.current < 1000))) return;
      lastReport.current = key;
      lastReportAt.current = now;
      lastRun.current = runId;
      void sendDeck(signal);
    };
    // Keep the wall where it is while the run changes under it.
    const keep = (next: Settings, undoable: Settings | null) => {
      if (undoable) {
        if (JSON.stringify(undoable) === JSON.stringify(next)) return;
        undoHistory.current = [...undoHistory.current.slice(-9), undoable];
      }
      setUndoCount(undoHistory.current.length);
      setIndex(at);
      setHeld(shown[at]?.id ?? null);
      save(next);
    };
    const onLive = (event: Event) => {
      const m = (event as CustomEvent<DeckMessage>).detail;
      if (!m) return;
      // A dropped line forgets what it last said, so the first report
      // after it goes out even if nothing on the screen changed.
      if (m.type === "disconnected") { transportReady.current = false; lastReport.current = ""; lastRun.current = ""; return; }
      if (["connected", "ready", "resync"].includes(m.type ?? "")) {
        transportReady.current = true;
        report();
        return;
      }
      if (m.type === "deck.hello") { report("screen", true, m.want); return; }
      if (!eligible() || m.screenId !== tabScreen.id || m.serviceKey !== scopeKey) return;
      if (m.type === "deck.state" || m.type === "deck.screen") return;
      if (m.type === "deck.rename" && m.name?.trim()) {
        const name = m.name.trim().slice(0, 80);
        try { window.localStorage.setItem("chaplScreenName", name); } catch { /* Keep the name for this session. */ }
        setScreenName(name);
        return;
      }
      const current = parse(readRaw(scopeKey), scopeKey);
      if (m.type === "deck.undo") {
        const previous = undoHistory.current.pop();
        if (previous) keep({ ...previous, lastSlide: current.lastSlide, timer: current.timer }, null);
        return;
      }
      if (m.type === "deck.edit" && m.edit) {
        const change = m.edit;
        const on = presenting ? (shown[at]?.id ?? null) : null;
        // What happens on the screen, or belongs to every service, is not
        // an edit to this run and is not undone with one.
        const mine = parseShared(readShared(scopeKey));
        switch (change.op) {
          case "message": setMessage(change.body.trim() ? { text: change.body.trim().slice(0, 160), seconds: change.seconds } : null); return;
          case "loop": setLoop(change.seconds ? { seconds: Math.max(5, Math.min(120, change.seconds)), untilStart: !countdownOver } : null); return;
          case "play": setPlaying(change.on); return;
          case "timer": save(edited(current, change, orderedSlides, on)); return;
          case "initials": saveShared(scopeKey, { ...mine, initials: change.on }); return;
          case "forget": saveShared(scopeKey, { ...mine, runs: mine.runs.filter((r) => r.id !== change.id) }); return;
          case "save": {
            const title = change.title.trim().slice(0, 80);
            if (!title) return;
            const same = mine.runs.find((r) => r.title.toLowerCase() === title.toLowerCase());
            const kept = { id: same?.id ?? crypto.randomUUID().slice(0, 8), title, run: reusable({ ...current, order: orderedSlides.map((s) => s.id) }) };
            saveShared(scopeKey, { ...mine, runs: [...mine.runs.filter((r) => r.id !== kept.id), kept].slice(-30) });
            return;
          }
          case "load": {
            const kept = mine.runs.find((r) => r.id === change.id);
            if (kept) keep(parse(JSON.stringify({ ...current, ...kept.run }), scopeKey), current);
            return;
          }
        }
        if (change.op !== "reading") {
          keep(edited(current, change, orderedSlides, on), current);
          return;
        }
        void lookUpScripture(change.reference).then((passage) => {
          const latest = parse(readRaw(scopeKey), scopeKey);
          keep(edited(latest, change, orderedSlides, on, passage), latest);
        });
        return;
      }
      if (m.type === "deck.style" && m.style) {
        const id = shown[at]?.id;
        const { title, subtitle, ...visual } = m.style;
        const previous = current.edits[id] ?? { title: "", subtitle: "" };
        const next = { ...current, appearance: presentationStyle({ ...current.appearance, ...visual }),
          edits: id ? { ...current.edits, [id]: { title: title ?? previous.title, subtitle: subtitle ?? previous.subtitle } } : current.edits };
        keep(next, current);
        return;
      }
      if (!m.type?.startsWith("deck.")) return;
      const action = m.type.slice(5);
      if (!presenting) {
        if (!["first", "resume", "goto"].includes(action)) return;
        setIndex(action === "resume" ? resumeSlide : action === "goto" ? Math.max(0, Math.min(shown.length - 1, m.slide ?? 0)) : 0);
        setHeld(null); setBlank(false);
        setLocalOutput(true); setPresenting(true);
        return;
      }
      if (action === "next") go(at + 1);
      else if (action === "prev") go(at - 1);
      else if (action === "first") go(0);
      else if (action === "resume") go(resumeSlide);
      else if (action === "last") go(shown.length - 1);
      else if (action === "goto") go(m.slide ?? 0);
      else if (action === "blank") setBlank(b => !b);
      else if (action === "end") {
        end();
      }
    };
    window.addEventListener("chapl:live", onLive);
    window.dispatchEvent(new Event("chapl:live-probe"));
    report(presenting ? "state" : "screen");
    return () => window.removeEventListener("chapl:live", onLive);
  }, [desktopOutput, audience, localOutput, scopeKey, sessionId, screenName, presenting, at, blank, resumeSlide, canResume, titlesKey, styleKey, runKey, nowKey, stageKey, countdownOver, undoCount, shown, orderedSlides, receiverId, go, end]);

  return (
    <>
      {desktopOutput && (presenting || audience || localOutput) && shown.length > 0 && (
        <Stage
          slides={shown}
          index={at}
          step={step}
          blank={blank || !presenting}
          setBlank={setBlank}
          go={go}
          onEnd={end}
          data={{ church, live, events, birthdays, giving, nextService, start: settings.start, initials: shared.initials }}
          now={JSON.parse(nowKey) as DeckNow}
          appearance={JSON.parse(styleKey)}
          audience
        />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* the stage                                                           */
/* ------------------------------------------------------------------ */

function Stage({
  appearance, audience,
  slides,
  index,
  step,
  blank,
  setBlank,
  go,
  onEnd,
  data,
  now,
}: {
  appearance: PresentationStyle; audience: boolean;
  slides: Slide[];
  index: number;
  step: 1 | -1;
  blank: boolean;
  setBlank: (fn: (b: boolean) => boolean) => void;
  go: (n: number) => void;
  onEnd: () => void;
  data: DeckData;
  now: DeckNow;
}) {
  const mounted = useSyncExternalStore(subscribeMounted, clientMounted, serverMounted);
  const [full, setFull] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const idle = useRef(0);
  const slide = slides[index];

  useWallSurface(mounted, stage);

  useEffect(() => {
    const onChange = () => setFull(Boolean(document.fullscreenElement));
    onChange();
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    const count = slides.length;
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const k = event.key;
      const move = (n: number) => {
        event.preventDefault();
        go(n);
      };
      if (k === "ArrowRight" || k === "ArrowDown" || k === "PageDown" || k === " " || k === "Enter") move(index + 1);
      else if (k === "ArrowLeft" || k === "ArrowUp" || k === "PageUp" || k === "Backspace") move(index - 1);
      else if (k === "Home") move(0);
      else if (k === "End") move(count - 1);
      else if (/^[1-9]$/.test(k)) move(Number(k) - 1);
      else if (k === "b" || k === "B" || k === ".") {
        event.preventDefault();
        setBlank((b) => !b);
      } else if (k === "f" || k === "F") {
        event.preventDefault();
        if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
        else document.documentElement.requestFullscreen?.().catch(() => {});
      } else if (k === "Escape") {
        event.preventDefault();
        onEnd();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, slides.length, go, setBlank, onEnd]);

  useEffect(() => {
    const node = stage.current;
    const wake = () => {
      node?.removeAttribute("data-idle");
      window.clearTimeout(idle.current);
      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        idle.current = window.setTimeout(() => node?.setAttribute("data-idle", ""), 2500);
      }
    };
    wake();
    window.addEventListener("pointermove", wake);
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake);
    return () => {
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
      window.clearTimeout(idle.current);
    };
  }, []);

  if (!mounted) return null;

  return createPortal(
    <div ref={stage} onDoubleClick={() => document.documentElement.requestFullscreen?.().catch(() => {})} tabIndex={-1} className="presenter" data-mode={appearance.mode} data-motion={appearance.motion ? "on" : "off"} role="dialog" aria-modal="true" aria-label="Presenting the service" data-blank={blank ? "" : undefined}>
      {/* Keyed on the slide, so each arrives fresh; the direction it came
          from decides which way it slides in. */}
      <DeckScreen appearance={appearance} message={now.message} moves={appearance.motion}>
        <SlideCanvas key={slide.id} slide={slide} appearance={appearance} data={data} dir={step === 1 ? "next" : "prev"} playing={Boolean(now.playing)} />
      </DeckScreen>

      {!audience && <nav className="presenter-controls" aria-label="Presentation">
        <button type="button" onClick={() => go(index - 1)} aria-label="Previous slide" disabled={index === 0}>
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </button>
        <div className="presenter-dots" aria-label="Slides">
          {slides.map((item, i) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Slide ${i + 1}: ${item.title}`}
              aria-current={i === index ? "step" : undefined}
              onClick={() => go(i)}
            />
          ))}
        </div>
        <button type="button" onClick={() => go(index + 1)} aria-label="Next slide" disabled={index === slides.length - 1}>
          <ChevronRight className="h-4 w-4" aria-hidden />
        </button>
        <span className="presenter-sep" aria-hidden />
        <button
          type="button"
          onClick={() =>
            document.fullscreenElement
              ? document.exitFullscreen?.().catch(() => {})
              : document.documentElement.requestFullscreen?.().catch(() => {})
          }
          aria-label={full ? "Leave full screen" : "Full screen"}
        >
          {full ? <Minimize2 className="h-4 w-4" aria-hidden /> : <Maximize2 className="h-4 w-4" aria-hidden />}
        </button>
        <button type="button" onClick={onEnd} aria-label="Stop presenting">
          <X className="h-4 w-4" aria-hidden />
        </button>
      </nav>}
    </div>,
    document.body,
  );
}
