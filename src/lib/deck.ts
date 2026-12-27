import type { PresentationStyle } from "@/lib/presentation";

/** One slide in the run, as the control deck lists it. */
export type DeckRow = {
  id: string; kind: string; title: string; summary: string; on: boolean; removable?: boolean;
  /** Slides that move together: a song's verses, a reading's pages. */
  group?: string;
  /** What the operator's own slides say, so a deck can draw them. */
  heading?: string; body?: string; lines?: { n?: number; text: string }[]; media?: DeckMedia;
  /** Words put over the slide, and the operator's private note. */
  words?: { title: string; subtitle: string }; note?: string;
};
/** A picture kept by the API, or a video by link. */
export type DeckMedia = { kind: "image" | "video" | "youtube"; url: string };
/** What is happening on the screen besides the slide. Always sent whole. */
export type DeckNow = {
  message?: string;
  /** Seconds each slide holds while the before-service loop runs. */
  loop?: number;
  /** When the talk began, and the minutes it has (0 counts up). */
  timer?: { since: number; minutes: number };
  playing?: boolean;
};
/** The words on the wall and the ones after: all a guest's preacher's screen is sent. */
export type DeckStage = { id: string; heading?: string; lines: string[]; next?: string };
/** The whole run of service, slides left out included, as the screen holds it. */
export type DeckRun = { rows: DeckRow[]; start: string; reading?: string; initials?: boolean; saved?: { id: string; title: string }[] };
/** One change to the run. The screen keeps the run, so the deck asks it. */
export type DeckEdit =
  | { op: "order"; ids: string[] }
  | { op: "toggle"; id: string; on: boolean }
  | { op: "remove"; id: string }
  | { op: "start"; start: string }
  | { op: "reading"; reference: string }
  | { op: "song" | "text"; title: string; body: string }
  | { op: "media"; title: string; media: DeckMedia }
  | { op: "note"; id: string; body: string }
  | { op: "initials"; on: boolean }
  /** `seconds` 0 stays until cleared; an empty body clears it. */
  | { op: "message"; body: string; seconds: number }
  /** `seconds` 0 stops it. */
  | { op: "loop"; seconds: number }
  | { op: "timer"; on: boolean; minutes: number }
  | { op: "play"; on: boolean }
  | { op: "save"; title: string }
  | { op: "load" | "forget"; id: string };

/**
 * One message between a service's screens and remotes while it is
 * presented: the remote's commands to the screen, and the screen's
 * position back to the remote. Posted to this app's `/api/deck`, which
 * passes it to the API on the service's channel (or, with no service,
 * the sender's own).
 */
export type DeckSignal = {
  action: "next" | "prev" | "first" | "last" | "goto" | "blank" | "end" | "state" | "hello" | "style" | "screen" | "rename" | "resume" | "undo" | "edit";
  slide?: number;
  blank?: boolean;
  titles?: string[];
  style?: Partial<PresentationStyle>;
  screenId?: string;
  serviceKey?: string;
  name?: string;
  presenting?: boolean;
  resumeSlide?: number;
  canUndo?: boolean;
  /** Sent when it changes, and to a deck that says it has none (`want`). */
  run?: DeckRun;
  runId?: string;
  want?: boolean;
  now?: DeckNow;
  /** Passed on to a service's guests, and to them alone. */
  stage?: DeckStage;
  edit?: DeckEdit;
  /**
   * The service the deck belongs to. Given, the signal goes on that
   * service's channel — every screen and remote of the people who could
   * run it — and the API refuses anyone who could not. Left out, it stays
   * on the sender's own devices.
   */
  sessionId?: string;
};

export type DeckMessage = Omit<DeckSignal, "action" | "sessionId"> & {
  type?: `deck.${DeckSignal["action"]}` | "connected" | "ready" | "resync" | "disconnected";
  /** Set by the API on a service's channel: which service, and who sent it. */
  session_id?: string;
  sender_id?: string;
};

export async function sendDeck(signal: DeckSignal): Promise<boolean> {
  try {
    const response = await fetch("/api/deck", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(signal),
      keepalive: true,
    });
    return response.ok;
  } catch {
    return false;
  }
}

type Said = Pick<DeckRow, "id" | "title" | "heading" | "body" | "lines" | "words">;
const wordsOf = (row: Said): string[] =>
  row.words?.title || row.words?.subtitle ? [row.words.title || row.title, row.words.subtitle].filter(Boolean)
    : row.lines?.length ? row.lines.map((l) => l.text) : [row.title, row.body ?? ""].filter(Boolean);

/** What the preacher's screen shows for a slide and the one after it, within what the API takes. */
export function stageOf(current?: Said, next?: Said): DeckStage | null {
  if (!current) return null;
  return {
    id: current.id.slice(0, 200),
    ...(current.heading ? { heading: current.heading.slice(0, 160) } : {}),
    lines: wordsOf(current).slice(0, 60).map((line) => line.slice(0, 600)),
    ...(next ? { next: wordsOf(next).slice(0, 2).join(" ").slice(0, 600) } : {}),
  };
}

const YOUTUBE_ID = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|live\/|shorts\/))([\w-]{11})/;

/** A pasted link as something the screen can play, or null. */
export function videoFrom(link: string): DeckMedia | null {
  const id = link.match(YOUTUBE_ID)?.[1];
  if (id) return { kind: "youtube", url: `https://www.youtube-nocookie.com/embed/${id}` };
  return /^https:\/\/\S+\.(mp4|webm|mov|m4v)(\?\S*)?$/i.test(link.trim()) ? { kind: "video", url: link.trim() } : null;
}

/** Minutes and seconds, longhand so Node and the browser agree. */
export function clockFace(seconds: number): string {
  const s = Math.max(0, Math.floor(Math.abs(seconds)));
  const two = (n: number) => String(n).padStart(2, "0");
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}` : `${two(Math.floor(s / 60))}:${two(s % 60)}`;
}

/** The talk's clock at a moment: counting up, or down to its length and then over. */
export function talkClock(timer: NonNullable<DeckNow["timer"]>, now: number): { text: string; over: boolean } {
  const gone = Math.max(0, (now - timer.since) / 1000);
  if (!timer.minutes) return { text: clockFace(gone), over: false };
  const left = timer.minutes * 60 - gone;
  return { text: `${left < 0 ? "+" : ""}${clockFace(left < 0 ? left : Math.ceil(left))}`, over: left < 0 };
}

/** "10:42", on this device's own clock. */
export function wallClock(now: number): string {
  const d = new Date(now);
  return `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`;
}
