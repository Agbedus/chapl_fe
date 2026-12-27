"use client";

import {
  ArrowDown, ArrowLeft, ArrowUp, Check, ChevronDown, ChevronLeft, ChevronRight, Copy, GripVertical, ImageUp, Loader2, Mic2, MonitorPlay, Play, Plus, RotateCcw, Square, Timer, Trash2, Undo2,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, useTransition, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { flushSync } from "react-dom";

import { addDeckPicture, deleteDeckPicture, listDeckPictures, type DeckPicture } from "@/app/actions/deck";
import { lookUpScripture } from "@/app/actions/scripture";
import { useDeckScreens, type Screen } from "@/components/deck-screens";
import { FIXED, ICON, slideFromRow, type DeckData, type DeckNotice, type Kind } from "@/components/deck-slides";
import { LookPanel, WordsPanel } from "@/components/presentation-settings";
import { desktopOutputAvailable, isThisTab, MOMENTS, STARTS } from "@/components/service-deck";
import { SlideFrame } from "@/components/slide-frame";
import { StageLinkButton } from "@/components/stage-link";
import { shrink } from "@/components/ui/image-field";
import { Listbox } from "@/components/ui/pickers";
import { Segment, useSlidingMark } from "@/components/ui/segment";
import { sendDeck, talkClock, videoFrom, wallClock, type DeckEdit, type DeckMessage, type DeckNow, type DeckRow, type DeckRun, type DeckSignal } from "@/lib/deck";
import { presentationStyle, type PresentationStyle } from "@/lib/presentation";

type Tab = "slides" | "add" | "words" | "look" | "tools";

const TABS: { id: Tab; label: string }[] = [
  { id: "slides", label: "Slides" },
  { id: "add", label: "Add" },
  { id: "words", label: "Words" },
  { id: "look", label: "Look" },
  { id: "tools", label: "Tools" },
];
const PAIRED = "chaplPairedScreen:remote";

/** From a tablet up the run is always out, so it stops being a tab. */
const WIDE = "(min-width: 768px)";
const readWide = () => window.matchMedia(WIDE).matches;
const serverNo = () => false;
function subscribeWide(changed: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
}
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Slides that belong together (a song's verses) as one piece. */
const blockOf = (row: DeckRow) => row.group ?? row.id;
function blocks(rows: DeckRow[]): { key: string; ids: string[] }[] {
  const out: { key: string; ids: string[] }[] = [];
  for (const row of rows) {
    const last = out.at(-1);
    if (last?.key === blockOf(row)) last.ids.push(row.id);
    else out.push({ key: blockOf(row), ids: [row.id] });
  }
  return out;
}

/** What the church's own slides are drawn from; the screen says the rest. */
export type DeckSource = Omit<DeckData, "start" | "initials"> & { notices: DeckNotice[] };

/**
 * The control deck: what is on the wall and what is next, drawn as the
 * wall draws them, the buttons that move it, the run of service, and
 * everything that can be done to the slides.
 *
 * It holds no slides of its own. A screen (this tab's, or the media
 * desk's computer) reports where it is and its whole run; everything
 * pressed here is a signal back to it. Signals to this very tab are
 * delivered on the page; the rest go over the service's channel, which
 * the API refuses to anyone who could not run that service.
 */
export function ControlDeck({ sessions, session, source }: { sessions: string[]; session?: string; source: DeckSource }) {
  const wide = useSyncExternalStore(subscribeWide, readWide, serverNo);
  const [chosen, setChosen] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [starting, setStarting] = useState(false);
  const [picked, setPicked] = useState<{ tab: Tab; from: "left" | "right" }>({ tab: "slides", from: "right" });
  const [editing, setEditing] = useState(false);
  // A slide pressed once is looked at here; pressed again it goes up.
  const [cue, setCue] = useState<string | null>(null);
  // An order just dropped, shown until the screen reports its own.
  const [draft, setDraft] = useState<string[] | null>(null);
  const startTimer = useRef<number | null>(null);
  const selected = useRef("");
  const list = useRef<HTMLOListElement>(null);

  const { screens, own, now, here, online } = useDeckScreens(sessions, (message, newRun) => {
    if (newRun) setDraft(null);
    if (message.presenting && (!selected.current || message.screenId === selected.current)) {
      if (startTimer.current != null) window.clearTimeout(startTimer.current);
      setStarting(false);
      setError("");
    }
  });
  const active = online.filter((s) => s.presenting);
  const screen = screens[chosen] ?? (active.length === 1 ? active[0] : (online.find((s) => s.screenId === own) ?? (online.length === 1 ? online[0] : undefined)));
  const connected = Boolean(screen && here(screen));
  const live = connected && Boolean(screen?.presenting);
  const reported: DeckRow[] = screen?.run?.rows ?? [];
  const rows = draft ? [...reported].sort((a, b) => draft.indexOf(a.id) - draft.indexOf(b.id)) : reported;
  const shown = rows.filter((r) => r.on);
  // Where the wall is, by the screen's own order, whatever is being dragged.
  const onWall = reported.filter((r) => r.on)[Math.max(0, screen?.slide ?? 0)];
  const at = Math.max(0, shown.findIndex((r) => r.id === onWall?.id));
  const resume = screen?.resumeSlide;
  const current = live ? shown[at] : (shown[resume ?? 0] ?? shown[0]);
  const cued = cue && cue !== (live ? current?.id : null) ? shown.find((r) => r.id === cue) : undefined;
  const next = cued ?? shown[(live ? at : (resume ?? 0)) + 1];
  const style = presentationStyle(screen?.style);
  const state: DeckNow = (connected && screen?.now) || {};
  const tab: Tab = wide && picked.tab === "slides" ? "add" : picked.tab;
  const wordy = current && !FIXED.includes(current.kind as Kind);
  const video = live && current?.media && current.media.kind !== "image";

  // What this page read is one service's; a screen on another service gets
  // the slides that depend on it by title.
  const foreign = Boolean(screen?.session_id && screen.session_id !== session);
  const data: DeckData = { ...source, live: foreign ? null : source.live, start: screen?.run?.start || "10:00", initials: Boolean(screen?.run?.initials) };
  const slideOf = (row?: DeckRow) => (row ? slideFromRow(row, { live: data.live, notices: source.notices }) : undefined);
  const styleOf = (row?: DeckRow) => presentationStyle({ ...style, title: row?.words?.title ?? "", subtitle: row?.words?.subtitle ?? "" });

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(PAIRED);
      if (saved) queueMicrotask(() => { setChosen(saved); selected.current = saved; });
    } catch { /* Pairing still works while this page is open. */ }
    const onBlocked = () => {
      if (startTimer.current != null) window.clearTimeout(startTimer.current);
      setStarting(false);
      setError("The browser blocked the screen’s window. Allow pop-ups for this site, then start again.");
    };
    window.addEventListener("chapl:output-blocked", onBlocked);
    return () => {
      window.removeEventListener("chapl:output-blocked", onBlocked);
      if (startTimer.current != null) window.clearTimeout(startTimer.current);
    };
  }, []);

  const pair = (id: string) => {
    selected.current = id;
    setChosen(id);
    try { window.sessionStorage.setItem(PAIRED, id); } catch { /* Keep it in memory. */ }
  };

  const send = async (signal: DeckSignal): Promise<boolean> => {
    if (!screen || !connected) { setError("No screen is connected."); return false; }
    setError("");
    pair(screen.screenId);
    if (["next", "prev", "goto", "first", "resume"].includes(signal.action)) setCue(null);
    const begins = !screen.presenting && ["first", "resume", "goto"].includes(signal.action);
    if (begins) {
      setStarting(true);
      if (startTimer.current != null) window.clearTimeout(startTimer.current);
      startTimer.current = window.setTimeout(() => {
        setStarting(false);
        setError("The screen has not answered. Check the computer, then start again.");
      }, 12000);
    }
    if (isThisTab(screen.screenId)) {
      // Opening a window needs the press itself, so this one never waits.
      window.dispatchEvent(begins
        ? new CustomEvent("chapl:present", { detail: { from: signal.action === "goto" ? (signal.slide ?? 0) : signal.action === "first" ? 0 : null } })
        : new CustomEvent<DeckMessage>("chapl:live", { detail: { ...signal, type: `deck.${signal.action}`, screenId: screen.screenId, serviceKey: screen.serviceKey } }));
      return true;
    }
    setSending(true);
    const ok = await sendDeck({ ...signal, sessionId: screen.session_id, screenId: screen.screenId, serviceKey: screen.serviceKey });
    setSending(false);
    if (!ok) {
      setStarting(false);
      if (startTimer.current != null) window.clearTimeout(startTimer.current);
      setError("Could not reach the screen. Try again.");
      return false;
    }
    navigator.vibrate?.(10);
    return true;
  };
  const edit = (change: DeckEdit) => send({ action: "edit", edit: change });
  const restyle = (patch: Partial<PresentationStyle>) => void send({ action: "style", style: patch });
  const show = (row: DeckRow) => void send({ action: "goto", slide: reported.filter((r) => r.on).findIndex((r) => r.id === row.id) });
  const reorder = (ids: string[]) => {
    if (ids.join("\n") === rows.map((r) => r.id).join("\n")) return;
    setDraft(ids);
    void edit({ op: "order", ids }).then((ok) => { if (!ok) setDraft(null); });
  };
  /** Puts one block before another (or last), those left out keeping their places. */
  const place = (key: string, before: string | null) => {
    const all = blocks(rows);
    const moving = all.find((b) => b.key === key);
    if (!moving || before === key) return;
    const rest = all.filter((b) => b !== moving);
    const to = before === null ? rest.length : rest.findIndex((b) => b.key === before);
    rest.splice(to < 0 ? rest.length : to, 0, moving);
    reorder(rest.flatMap((b) => b.ids));
  };
  const seen = blocks(rows.filter((r) => r.on || editing));
  const nudge = (key: string, by: -1 | 1) => {
    const from = seen.findIndex((b) => b.key === key), to = from + by;
    if (from < 0 || to < 0 || to >= seen.length) return;
    place(key, by < 0 ? seen[to].key : (seen[to + 1]?.key ?? null));
  };
  const drag = useDragBlocks(list, place);

  // The keys a clicker and a keyboard send, unless somebody is typing.
  const sendRef = useRef(send);
  useEffect(() => { sendRef.current = send; });
  useEffect(() => {
    if (!live) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as HTMLElement | null)?.closest("input, textarea, select, [role='listbox'], [role='combobox'], [contenteditable]")) return;
      const action = ({ ArrowRight: "next", PageDown: "next", ArrowLeft: "prev", PageUp: "prev", b: "blank" } as const)[event.key];
      if (!action) return;
      event.preventDefault();
      void sendRef.current({ action });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [live]);

  // Keep the slide on the wall in sight in the run, without moving the page.
  const wallId = live ? current?.id : undefined;
  useEffect(() => {
    const box = list.current;
    const row = box?.querySelector<HTMLElement>("[aria-current]")?.closest("li");
    if (!box || !row || box.hasAttribute("data-dragging") || box.scrollHeight <= box.clientHeight) return;
    box.scrollTo({ top: row.offsetTop - box.clientHeight / 3, behavior: still() ? "auto" : "smooth" });
  }, [wallId]);
  useSlidingMark(list, ".cd-slide[aria-current]");

  const busy = sending || !connected;
  const status = !screen ? (online.length > 1 ? "Choose a screen" : "Looking for a screen") : !connected ? "Screen lost" : live ? `${state.loop ? "Looping" : "On screen"} · ${at + 1} of ${shown.length}` : "Ready";
  const talk = state.timer && now ? talkClock(state.timer, now) : null;
  const target = cued ?? current;

  return (
    <div className="cd" data-tab={tab}>
      <header className="cd-bar">
        <Link href={`/app/live${session ? `?session=${encodeURIComponent(session)}` : ""}`} className="cd-icon" aria-label="Back to Live service"><ArrowLeft className="h-4 w-4" aria-hidden /></Link>
        <div className="min-w-0 flex-1">
          <h1 className="cd-title">Control deck</h1>
          <p className="cd-status" role="status"><span className={live ? "presenter-live" : "cd-dot"} data-on={connected ? "" : undefined} aria-hidden /> {status}</p>
        </div>
        {screen?.canUndo && <button type="button" className="cd-icon" disabled={busy} onClick={() => void send({ action: "undo" })} aria-label="Undo last change" title="Undo last change"><Undo2 className="h-4 w-4" aria-hidden /></button>}
        <ScreenPicker session={session} screens={online} screen={connected ? screen : undefined} onPair={(id) => { pair(id); setDraft(null); setCue(null); setError(""); }} onRename={(name) => void send({ action: "rename", name })} />
        {live && <button type="button" className="btn btn-sm btn-quiet" disabled={busy} onClick={() => void send({ action: "end" })}>End</button>}
      </header>

      {error && <p role="alert" className="cd-error">{error}</p>}

      <section className="cd-stage" aria-label="On the screen">
        <div className="cd-monitor" data-live={live ? "" : undefined}>
          {screen && current ? (
            <SlideFrame slide={slideOf(current)} appearance={styleOf(current)} data={data} blank={live && screen.blank} message={live ? state.message : undefined} label={live ? (screen.blank ? "The screen is blank" : `On the screen: ${current.title}`) : `First up: ${current.title}`} />
          ) : <p className="cd-quiet">Open Live service on the front computer</p>}
        </div>
        <div className="cd-after">
          {next && (
            <div className="cd-next" data-cued={cued ? "" : undefined}>
              <SlideFrame slide={slideOf(next)} appearance={styleOf(next)} data={data} label={`${cued ? "Chosen" : "Next"}: ${next.title}`} />
              <p><span>{cued ? "Chosen" : "Next"}</span>{next.title}</p>
              {cued && <button type="button" className="btn btn-sm btn-quiet" onClick={() => setCue(null)}>Cancel</button>}
            </div>
          )}
          <div className="cd-clocks tnum">
            {now > 0 && <span className="cd-clock">{wallClock(now)}</span>}
            {talk ? <span className="cd-talk" data-over={talk.over ? "" : undefined} role="timer" aria-label="Sermon clock">{talk.text}</span>
              : connected && <button type="button" className="cd-icon" disabled={busy} onClick={() => void edit({ op: "timer", on: true, minutes: 30 })} aria-label="Start a 30 minute sermon clock" title="Start a 30 minute sermon clock"><Timer className="h-4 w-4" aria-hidden /></button>}
          </div>
        </div>
        {current?.note && <p className="cd-note">{current.note}</p>}
      </section>

      <div className="cd-pad" data-live={live ? "" : undefined}>
        {live ? (
          <>
            <button type="button" className="cd-key" disabled={busy || at === 0} onClick={() => void send({ action: "prev" })} aria-label="Previous slide"><ChevronLeft className="h-6 w-6" aria-hidden /></button>
            <button type="button" className="cd-key" disabled={busy} aria-pressed={Boolean(screen?.blank)} onClick={() => void send({ action: "blank" })}>{screen?.blank ? "Show" : "Blank"}</button>
            {video && <button type="button" className="cd-key" disabled={busy} aria-pressed={Boolean(state.playing)} onClick={() => void edit({ op: "play", on: !state.playing })}>{state.playing ? <Square className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />} {state.playing ? "Stop" : "Play"}</button>}
            {cued ? <button type="button" className="cd-key cd-key-go" disabled={busy} onClick={() => show(cued)}>Show slide <ChevronRight className="h-6 w-6" aria-hidden /></button>
              : <button type="button" className="cd-key cd-key-go" disabled={busy || at >= shown.length - 1} onClick={() => void send({ action: "next" })}>Next <ChevronRight className="h-6 w-6" aria-hidden /></button>}
          </>
        ) : (
          <>
            {resume != null && resume > 0 && <button type="button" className="cd-key" disabled={busy || starting} onClick={() => void send({ action: "first" })}><RotateCcw className="h-4 w-4" aria-hidden /> Start over</button>}
            <button type="button" className="cd-key cd-key-go" disabled={busy || starting} onClick={() => (cued ? show(cued) : void send({ action: resume ? "resume" : "first" }))}>
              <MonitorPlay className="h-5 w-5" aria-hidden /> {starting ? "Starting…" : cued ? "Start here" : resume ? "Resume" : "Start presenting"}
            </button>
          </>
        )}
      </div>

      <div className="cd-side">
        <Segment className="cd-tabs" label="Control deck sections">
          {TABS.map((t, i) => <button key={t.id} type="button" data-tab={t.id} aria-pressed={tab === t.id} onClick={() => setPicked({ tab: t.id, from: i < TABS.findIndex((x) => x.id === tab) ? "left" : "right" })}>{t.label}</button>)}
        </Segment>
        <div key={tab} className="cd-panel" data-from={picked.from} hidden={tab === "slides"}>
          {!connected ? <p className="cd-quiet">Connect a screen to change its slides.</p>
            : tab === "add" ? <AddPanel reading={screen?.run?.reading} rows={reported} disabled={busy} onAdd={(change) => void edit(change)} />
              : tab === "look" ? (
                <LookPanel appearance={style} onChange={restyle}>
                  <div className="cd-line">
                    <span>Birthday photos</span>
                    <button type="button" role="switch" aria-checked={!screen?.run?.initials} aria-label="Birthday photos" className="deck-switch" disabled={busy} onClick={() => void edit({ op: "initials", on: !screen?.run?.initials })}><span /></button>
                  </div>
                </LookPanel>
              )
                : tab === "tools" ? <ToolsPanel live={live} state={state} run={screen?.run} disabled={busy} onEdit={(change) => void edit(change)} />
                  : (
                    <div className="cd-form">
                      {live && wordy ? <WordsPanel key={`${current.id}:${style.title}:${style.subtitle}`} appearance={style} original={current.title} onChange={restyle} />
                        : <p className="cd-quiet">{live ? "This slide’s words are fixed." : "Start presenting to change a slide’s words."}</p>}
                      {target && <NoteForm key={`${target.id}:${target.note ?? ""}`} row={target} disabled={busy} onSave={(body) => void edit({ op: "note", id: target.id, body })} />}
                    </div>
                  )}
        </div>
      </div>

      <section className="cd-slides" aria-label="Run of service">
        <div className="cd-slides-head">
          <h2>Slides <span className="tnum">{shown.length || ""}</span></h2>
          {rows.length > 0 && <button type="button" className="btn btn-sm btn-quiet" aria-pressed={editing} onClick={() => setEditing(!editing)}>{editing ? "Done" : "Edit"}</button>}
        </div>
        {editing && screen?.run && (
          <div className="cd-line cd-start"><span>Service starts</span><Listbox variant="sm" label="Service starts at" value={screen.run.start} onChange={(start) => void edit({ op: "start", start })} options={STARTS} /></div>
        )}
        <ol ref={list} className="cd-list slides-to" data-editing={editing ? "" : undefined}>
          {rows.map((row) => {
            if (!row.on && !editing) return null;
            const Icon = ICON[row.kind as Kind] ?? Play;
            const n = shown.indexOf(row);
            const onNow = live && row.id === current?.id;
            const key = blockOf(row);
            const lead = rows.find((r) => blockOf(r) === key) === row;
            const spot = seen.findIndex((b) => b.key === key);
            return (
              <li key={row.id} data-block={key} data-off={row.on ? undefined : ""}>
                <button type="button" className="cd-grip" disabled={busy} aria-label={`Move ${row.title}`} title="Drag to move" {...drag(key)}
                  onKeyDown={(event: ReactKeyboardEvent) => {
                    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                    event.preventDefault();
                    nudge(key, event.key === "ArrowUp" ? -1 : 1);
                  }}><GripVertical className="h-4 w-4" aria-hidden /></button>
                <button type="button" className="cd-slide" disabled={busy || !row.on || editing} aria-current={onNow ? "step" : undefined} data-cued={row.id === cued?.id ? "" : undefined}
                  onClick={() => { if (row.id === cued?.id) show(row); else setCue(onNow ? null : row.id); }}>
                  <span className="deck-icon" data-kind={row.kind} aria-hidden><Icon className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1"><span className="deck-title">{row.title}</span>{row.summary && <span className="deck-summary">{row.summary}</span>}</span>
                  {!editing && <span className="cd-n tnum">{row.id === cued?.id ? "Show" : n + 1}</span>}
                </button>
                {editing && (
                  <span className="cd-row-tools">
                    {row.removable && <button type="button" className="cd-icon" disabled={busy} onClick={() => void edit({ op: "remove", id: row.id })} aria-label={`Remove ${row.title}`}><Trash2 className="h-4 w-4" aria-hidden /></button>}
                    {lead && <>
                      <button type="button" className="cd-icon" disabled={busy || spot === 0} onClick={() => nudge(key, -1)} aria-label={`Move ${row.title} up`}><ArrowUp className="h-4 w-4" aria-hidden /></button>
                      <button type="button" className="cd-icon" disabled={busy || spot === seen.length - 1} onClick={() => nudge(key, 1)} aria-label={`Move ${row.title} down`}><ArrowDown className="h-4 w-4" aria-hidden /></button>
                    </>}
                    <button type="button" role="switch" aria-checked={row.on} aria-label={`Show ${row.title}`} className="deck-switch" disabled={busy} onClick={() => void edit({ op: "toggle", id: row.id, on: !row.on })}><span /></button>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        {rows.length === 0 && <p className="cd-quiet">The slides appear here once a screen is connected.</p>}
      </section>
    </div>
  );
}

/**
 * Dragging a block of the list by its grip, with a mouse or a finger. The
 * rows are moved on their nodes, so nothing renders until the drop; then
 * the list takes its new order and every row settles from where it was.
 */
function useDragBlocks(list: React.RefObject<HTMLOListElement | null>, onDrop: (key: string, before: string | null) => void) {
  return (key: string) => ({
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
      const box = list.current, grip = event.currentTarget;
      if (!box || event.button !== 0) return;
      event.preventDefault();
      grip.focus({ preventScroll: true });
      grip.setPointerCapture(event.pointerId);

      const parts: { key: string; nodes: HTMLElement[]; top: number; bottom: number }[] = [];
      for (const node of box.querySelectorAll<HTMLElement>(":scope > li")) {
        const top = node.offsetTop, bottom = top + node.offsetHeight, last = parts.at(-1);
        if (last && last.key === node.dataset.block) { last.nodes.push(node); last.bottom = bottom; }
        else parts.push({ key: node.dataset.block ?? "", nodes: [node], top, bottom });
      }
      const from = parts.findIndex((p) => p.key === key);
      if (from < 0) return;
      const mine = parts[from], tall = mine.bottom - mine.top + 2;
      const scroller = box.scrollHeight > box.clientHeight + 1 ? box : document.scrollingElement!;
      const startScroll = scroller.scrollTop, startY = event.clientY;
      let y = startY, to = from, frame = 0;

      const draw = () => {
        const by = Math.max(-mine.top, Math.min(parts.at(-1)!.bottom - mine.bottom, y - startY + scroller.scrollTop - startScroll));
        const middle = (mine.top + mine.bottom) / 2 + by;
        to = parts.filter((p, i) => i !== from && (p.top + p.bottom) / 2 < middle + (i > from ? tall / 2 : -tall / 2)).length;
        parts.forEach((p, i) => {
          const shift = i === from ? by : i > from && i <= to ? -tall : i < from && i >= to ? tall : 0;
          for (const node of p.nodes) node.style.translate = shift ? `0 ${shift}px` : "";
        });
      };
      // Near an edge the list goes on under the finger.
      const edge = () => {
        const seen = scroller === box ? box.getBoundingClientRect() : { top: 64, bottom: window.innerHeight - 140 };
        const past = y < seen.top + 44 ? y - seen.top - 44 : y > seen.bottom - 44 ? y - seen.bottom + 44 : 0;
        if (past) { scroller.scrollTop += Math.max(-12, Math.min(12, past / 4)); draw(); }
        frame = requestAnimationFrame(edge);
      };
      box.setAttribute("data-dragging", "");
      for (const node of mine.nodes) node.setAttribute("data-held", "");
      frame = requestAnimationFrame(edge);

      const onMove = (move: PointerEvent) => { y = move.clientY; draw(); };
      const finish = (drop: boolean) => {
        cancelAnimationFrame(frame);
        grip.removeEventListener("pointermove", onMove);
        grip.removeEventListener("pointerup", onUp);
        grip.removeEventListener("pointercancel", onCancel);
        window.removeEventListener("keydown", onKey, true);
        const nodes = parts.flatMap((p) => p.nodes);
        const was = nodes.map((node) => node.getBoundingClientRect().top);
        const rest = parts.filter((_, i) => i !== from);
        if (drop && to !== from) flushSync(() => onDrop(key, rest[to]?.key ?? null));
        box.removeAttribute("data-dragging");
        for (const node of nodes) node.style.translate = "";
        nodes.forEach((node, i) => {
          node.removeAttribute("data-held");
          const by = was[i] - node.getBoundingClientRect().top;
          if (Math.abs(by) > 1 && !still()) node.animate([{ translate: `0 ${by}px` }, { translate: "0 0" }], { duration: 220, easing: "cubic-bezier(0.32, 0.72, 0, 1)" });
        });
      };
      const onUp = () => finish(true);
      const onCancel = () => finish(false);
      const onKey = (press: KeyboardEvent) => { if (press.key === "Escape") { press.stopPropagation(); finish(false); } };
      grip.addEventListener("pointermove", onMove);
      grip.addEventListener("pointerup", onUp);
      grip.addEventListener("pointercancel", onCancel);
      window.addEventListener("keydown", onKey, true);
    },
  });
}

/** Which screen this deck drives, its name, and the way in from a phone. */
function ScreenPicker({ screens, screen, session, onPair, onRename }: { session?: string; screens: Screen[]; screen?: Screen; onPair: (id: string) => void; onRename: (name: string) => void }) {
  const box = useRef<HTMLDetailsElement>(null);
  const [copied, setCopied] = useState(false);
  const close = useCallback(() => { if (box.current) box.current.open = false; }, []);
  useEffect(() => {
    const outside = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) close(); };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", onKey); };
  }, [close]);
  const name = (s: Screen) => s.name ?? "Presentation screen";
  return (
    <details ref={box} className="cd-picker">
      <summary className="btn btn-sm btn-quiet" aria-label={`Screen: ${screen ? name(screen) : "none"}`}><MonitorPlay className="h-3.5 w-3.5 shrink-0" aria-hidden /><span className="truncate">{screen ? name(screen) : "Screens"}</span><ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden /></summary>
      <div className="cd-picker-card">
        {screens.length === 0 && <p className="cd-quiet">No screen found yet.</p>}
        {screens.map((s) => (
          <button key={s.screenId} type="button" className="cd-choice" aria-pressed={s.screenId === screen?.screenId} onClick={() => { onPair(s.screenId); close(); }}>
            <span className="truncate">{name(s)}</span>
            <span className="text-ink-3">{s.presenting ? "Presenting" : "Ready"} · {s.screenId.slice(0, 4)}</span>
          </button>
        ))}
        {screen && (
          <form key={`${screen.screenId}:${screen.name}`} className="flex gap-2" onSubmit={(event) => { event.preventDefault(); const value = String(new FormData(event.currentTarget).get("name") ?? "").trim(); if (value) onRename(value); }}>
            <input className="deck-input min-w-0 flex-1" name="name" aria-label="Screen name" defaultValue={name(screen)} maxLength={80} required />
            <button className="btn btn-sm btn-quiet" type="submit">Rename</button>
          </form>
        )}
        <a className="btn btn-sm btn-quiet w-full" href={`/app/live/stage?${new URLSearchParams({ ...(session ? { session } : {}), ...(screen ? { screen: screen.screenId } : {}) })}`} target="_blank" onClick={close}><Mic2 className="h-3.5 w-3.5" aria-hidden /> Preacher’s screen</a>
        {(screen?.session_id ?? session) && <StageLinkButton session={(screen?.session_id ?? session)!} />}
        <button type="button" className="btn btn-sm btn-quiet w-full" onClick={() => {
          if (!desktopOutputAvailable() && navigator.share) { void navigator.share({ url: `${window.location.origin}/app/live/remote` }).catch(() => {}); return; }
          void navigator.clipboard?.writeText(`${window.location.origin}/app/live/remote`).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1600); });
        }}>
          {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />} {copied ? "Copied" : "Copy link for another device"}
        </button>
      </div>
    </details>
  );
}

/** Slides of the operator's own. On air, each goes straight after the one showing. */
function AddPanel({ reading, rows, disabled, onAdd }: { reading?: string; rows: DeckRow[]; disabled: boolean; onAdd: (change: DeckEdit) => void }) {
  const [kind, setKind] = useState<"text" | "reading" | "song" | "image" | "video">("text");
  const [problem, setProblem] = useState("");
  const [looking, look] = useTransition();
  const addReading = (asked: string, done?: () => void) => {
    setProblem("");
    look(async () => {
      const passage = await lookUpScripture(asked);
      if (!passage) { setProblem("Not found. Try “Romans 12:5” or “Psalm 23”."); return; }
      onAdd({ op: "reading", reference: passage.reference });
      done?.();
    });
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get("title") ?? "").trim(), body = String(data.get("body") ?? "").trim();
    setProblem("");
    if (kind === "reading") { if (title) addReading(title, () => form.reset()); return; }
    if (kind === "video") {
      const media = videoFrom(body);
      if (!media) { setProblem("Paste a YouTube link, or a link ending in .mp4."); return; }
      onAdd({ op: "media", title: title || "Video", media });
    } else if (kind !== "image" && title) onAdd({ op: kind, title, body });
    form.reset();
  };
  return (
    <div className="cd-form">
      <Segment label="What to add" className="cd-segment cd-segment-tight">
        {([["text", "Title"], ["reading", "Reading"], ["song", "Song"], ["image", "Picture"], ["video", "Video"]] as const).map(([id, label]) => <button key={id} type="button" aria-pressed={kind === id} onClick={() => { setKind(id); setProblem(""); }}>{label}</button>)}
      </Segment>
      {kind === "text" && <div className="flex flex-wrap gap-2">
        {MOMENTS.map((m) => <button key={m} type="button" className="btn btn-sm btn-quiet" disabled={disabled} onClick={() => onAdd({ op: "text", title: m, body: "" })}><Plus className="h-3.5 w-3.5" aria-hidden /> {m}</button>)}
      </div>}
      {kind === "reading" && reading && <button type="button" className="btn btn-sm btn-quiet justify-self-start" disabled={disabled || looking} onClick={() => addReading(reading)}><Plus className="h-3.5 w-3.5" aria-hidden /> Today&rsquo;s reading · {reading}</button>}
      {kind === "image" ? <PictureShelf rows={rows} disabled={disabled} onAdd={onAdd} /> : (
        <form key={kind} className="cd-form" onSubmit={submit}>
          {kind === "video" && <input name="body" type="url" required maxLength={1024} className="deck-input" aria-label="Video link" placeholder="YouTube or .mp4 link" />}
          <input name="title" required={kind !== "video"} maxLength={kind === "reading" ? 120 : 200} className="deck-input" aria-label={kind === "reading" ? "Scripture reference" : kind === "song" ? "Song title" : kind === "video" ? "Title" : "Heading"} placeholder={kind === "reading" ? "Romans 12:4-8" : kind === "song" ? "Song title" : kind === "video" ? "Title (optional)" : "Heading"} />
          {kind === "text" && <input name="body" maxLength={300} className="deck-input" aria-label="A line under it" placeholder="A line under it (optional)" />}
          {kind === "song" && <textarea name="body" required maxLength={8000} rows={5} className="deck-input resize-y" aria-label="Lyrics" placeholder="Lyrics · a blank line between verses" />}
          {problem && <p role="alert" className="cd-error">{problem}</p>}
          <div className="flex items-center gap-3">
            <button type="submit" className="btn btn-sm btn-primary" disabled={disabled || looking}>{looking ? "Finding…" : "Add slide"}</button>
            {kind === "reading" && <span className="cd-quiet">King James Version</span>}
            {kind === "song" && <span className="cd-quiet">Licensed lyrics only</span>}
          </div>
        </form>
      )}
    </div>
  );
}

/** The church's pictures: press one to add it, or bring another. */
function PictureShelf({ rows, disabled, onAdd }: { rows: DeckRow[]; disabled: boolean; onAdd: (change: DeckEdit) => void }) {
  const [pictures, setPictures] = useState<DeckPicture[] | null>(null);
  const [problem, setProblem] = useState("");
  const [asking, setAsking] = useState<string | null>(null);
  const [working, work] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let gone = false;
    void listDeckPictures().then((all) => { if (!gone) setPictures(all); });
    return () => { gone = true; };
  }, []);
  const take = (file?: File) => {
    if (!file) return;
    setProblem("");
    work(async () => {
      const data = await shrink(file, false, 1920).catch(() => null);
      if (!data) { setProblem("That file could not be read as a picture. Try a JPEG or PNG."); return; }
      const added = await addDeckPicture(data);
      if (!added.picture) { setProblem(added.error ?? "The picture was not saved. Try again."); return; }
      const { picture } = added;
      setPictures((all) => [picture, ...(all ?? [])]);
      onAdd({ op: "media", title: file.name.replace(/\.\w+$/, "").slice(0, 80) || "Picture", media: { kind: "image", url: picture.url } });
    });
  };
  const forget = (picture: DeckPicture) => work(async () => {
    setAsking(null);
    if (!(await deleteDeckPicture(picture.id))) { setProblem("The picture was not deleted. Try again."); return; }
    setPictures((all) => (all ?? []).filter((p) => p.id !== picture.id));
    for (const row of rows) if (row.media?.url === picture.url) onAdd({ op: "remove", id: row.id });
  });
  return (
    <>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" tabIndex={-1} aria-label="Picture file" onChange={(event) => { take(event.target.files?.[0]); event.target.value = ""; }} />
      <button type="button" className="btn btn-sm btn-primary justify-self-start" disabled={disabled || working} onClick={() => input.current?.click()}>
        {working ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <ImageUp className="h-3.5 w-3.5" aria-hidden />} {working ? "Working…" : "Upload"}
      </button>
      {problem && <p role="alert" className="cd-error">{problem}</p>}
      {pictures && pictures.length > 0 && (
        <ul className="cd-shelf">
          {pictures.map((p, i) => (
            <li key={p.id}>
              <button type="button" className="cd-swatch" style={{ backgroundImage: `url("${p.url}")` }} disabled={disabled} aria-label={`Add picture ${i + 1}`} onClick={() => onAdd({ op: "media", title: "Picture", media: { kind: "image", url: p.url } })} />
              {asking === p.id ? <button type="button" className="cd-credit text-ruby" disabled={working} onBlur={() => setAsking(null)} autoFocus onClick={() => forget(p)}>Delete for good?</button>
                : <button type="button" className="cd-credit" onClick={() => setAsking(p.id)} aria-label={`Delete picture ${i + 1}`}>Delete</button>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** A note to whoever is running the screen. It stays on the deck. */
function NoteForm({ row, disabled, onSave }: { row: DeckRow; disabled: boolean; onSave: (body: string) => void }) {
  return (
    <form className="cd-form" onSubmit={(event) => { event.preventDefault(); onSave(String(new FormData(event.currentTarget).get("note") ?? "")); }}>
      <label className="cd-field">Private note · {row.title}<textarea className="deck-input" name="note" defaultValue={row.note} maxLength={1000} rows={3} placeholder="Only this deck shows it" /></label>
      <button className="btn btn-sm btn-quiet justify-self-start" type="submit" disabled={disabled}>Save note</button>
    </form>
  );
}

const STAYS = [[30, "30 sec"], [60, "1 min"], [0, "Stays"]] as const;
const LOOP_STEPS = [[0, "Off"], [10, "10 s"], [15, "15 s"], [30, "30 s"]] as const;
const LENGTHS = [[0, "Up"], [20, "20"], [30, "30"], [45, "45"]] as const;

/** What runs beside the slides: a message, the loop before, the clock, saved runs. */
function ToolsPanel({ live, state, run, disabled, onEdit }: { live: boolean; state: DeckNow; run?: DeckRun; disabled: boolean; onEdit: (change: DeckEdit) => void }) {
  const [stays, setStays] = useState<number>(60);
  const [minutes, setMinutes] = useState<number>(state.timer?.minutes ?? 30);
  const [asking, setAsking] = useState<string | null>(null);
  const saved = run?.saved ?? [];
  return (
    <div className="cd-form cd-tools">
      <section className="cd-form">
        <h3>Message over the slide</h3>
        {state.message ? (
          <div className="cd-line"><span className="min-w-0 truncate text-ink">{state.message.replace("\n", " · ")}</span><button type="button" className="btn btn-sm btn-quiet" disabled={disabled} onClick={() => onEdit({ op: "message", body: "", seconds: 0 })}>Clear</button></div>
        ) : (
          <form className="cd-form" onSubmit={(event) => {
            event.preventDefault();
            const typed = new FormData(event.currentTarget);
            const line = (name: string) => String(typed.get(name) ?? "").trim();
            if (line("body")) onEdit({ op: "message", body: [line("body"), line("under")].filter(Boolean).join("\n"), seconds: stays });
          }}>
            <input name="body" required maxLength={100} className="deck-input" aria-label="Message" placeholder="Rev. Ama Mensah" />
            <input name="under" maxLength={59} className="deck-input" aria-label="Line under it" placeholder="Line under it, if any" />
            <div className="flex items-center gap-2">
              <Segment label="How long it stays" className="cd-segment cd-segment-tight flex-1">{STAYS.map(([n, label]) => <button key={n} type="button" aria-pressed={stays === n} onClick={() => setStays(n)}>{label}</button>)}</Segment>
              <button type="submit" className="btn btn-sm btn-primary" disabled={disabled || !live}>Show</button>
            </div>
          </form>
        )}
      </section>
      <section className="cd-form">
        <h3>Loop before the service</h3>
        <Segment label="Loop before the service">{LOOP_STEPS.map(([n, label]) => <button key={n} type="button" disabled={disabled || !live} aria-pressed={(state.loop ?? 0) === n} onClick={() => onEdit({ op: "loop", seconds: n })}>{label}</button>)}</Segment>
      </section>
      <section className="cd-form">
        <h3>Sermon clock</h3>
        <div className="flex items-center gap-2">
          <Segment label="Minutes" className="cd-segment flex-1">{LENGTHS.map(([n, label]) => <button key={n} type="button" aria-pressed={(state.timer?.minutes ?? minutes) === n} onClick={() => { setMinutes(n); if (state.timer) onEdit({ op: "timer", on: true, minutes: n }); }}>{label}</button>)}</Segment>
          <button type="button" className={`btn btn-sm ${state.timer ? "btn-quiet" : "btn-primary"}`} disabled={disabled} onClick={() => onEdit({ op: "timer", on: !state.timer, minutes })}>{state.timer ? "Stop" : "Start"}</button>
        </div>
      </section>
      <section className="cd-form">
        <h3>Saved runs</h3>
        <form className="flex gap-2" onSubmit={(event) => {
          event.preventDefault();
          const title = String(new FormData(event.currentTarget).get("title") ?? "").trim();
          if (!title) return;
          onEdit({ op: "save", title });
          event.currentTarget.reset();
        }}>
          <input name="title" required maxLength={80} className="deck-input min-w-0 flex-1" aria-label="Name for this run" placeholder="Name this run" />
          <button type="submit" className="btn btn-sm btn-quiet" disabled={disabled}>Save</button>
        </form>
        {saved.map((r) => (
          <div key={r.id} className="cd-line">
            <span className="min-w-0 flex-1 truncate text-ink">{r.title}</span>
            <button type="button" className="btn btn-sm btn-quiet" disabled={disabled} onClick={() => onEdit({ op: "load", id: r.id })}>Use</button>
            {asking === r.id ? <button type="button" className="btn btn-sm btn-quiet text-ruby" disabled={disabled} autoFocus onBlur={() => setAsking(null)} onClick={() => { setAsking(null); onEdit({ op: "forget", id: r.id }); }}>Delete?</button>
              : <button type="button" className="cd-icon" disabled={disabled} aria-label={`Delete ${r.title}`} onClick={() => setAsking(r.id)}><Trash2 className="h-4 w-4" aria-hidden /></button>}
          </div>
        ))}
      </section>
    </div>
  );
}
