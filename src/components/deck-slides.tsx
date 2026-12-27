"use client";

import {
  BookOpen, Cake, CalendarDays, Clock3, DoorOpen, Film, Hand, HandHeart, Image as ImageIcon, Megaphone, Music, Play, QrCode, Sparkles, Sunset, Type, Users,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { DotNumeral, paintNumeral } from "@/components/landing/dot-numeral";
import { PresentationBackdrop } from "@/components/presentation-settings";
import { TheatreRoom } from "@/components/theatre-room";
import { rings } from "@/lib/cluster";
import type { DeckMedia, DeckRow } from "@/lib/deck";
import type { Schemas } from "@/lib/generated/api";
import type { PresentationStyle } from "@/lib/presentation";

/*
 * What goes on the wall, drawn from data and nothing else: the audience
 * window and the control deck's previews render the same component, so
 * a preview is the slide, not a drawing of it.
 */

export type Live = Schemas["LiveService"];
export type Prompt = Schemas["LivePrompt"];

export type DeckNotice = { id: string; title: string; content: string; pinned: boolean };
export type DeckEvent = { id: string; title: string; startsAt: string; allDay: boolean; location: string | null };
/** How to give, from the church's own contact details. */
export type DeckGiving = { phone: string | null; email: string | null; website: string | null };
/** The next service that has not started, for the Closing slide. */
export type DeckNextService = { title: string; startsAt: string };
/** Somebody with a birthday this week: `on` is the date it falls, YYYY-MM-DD. */
export type DeckBirthday = { name: string; avatar: string | null; on: string; today?: boolean };
export type Song = { id: string; title: string; lyrics: string };
/** A slide of the operator's own: a heading, and a line under it. */
export type TextSlide = { id: string; title: string; body: string };

export type Kind =
  | "welcome" | "countdown" | "code" | "room" | "newhere" | "message" | "scripture" | "song" | "question"
  | "notice" | "events" | "birthdays" | "giving" | "closing" | "text" | "image" | "video";

export type Slide = {
  /** Stable across refreshes, so switching one off sticks. */
  id: string;
  kind: Kind;
  title: string;
  summary: string;
  /** What a scripture or song slide shows. */
  lines?: { n?: number; text: string }[];
  heading?: string;
  prompt?: Prompt;
  /** For a scripture passage or a song: what the remove button takes out. */
  removes?: { type: "passage" | "song" | "text" | "media"; key: string };
  /** A title slide's line under its heading. */
  body?: string;
  /** A picture or a video. */
  media?: DeckMedia;
  /** A notice slide's notice. */
  notice?: DeckNotice;
};

export const ICON: Record<Kind, typeof Play> = {
  welcome: Sparkles,
  countdown: Clock3,
  code: QrCode,
  room: Users,
  message: BookOpen,
  scripture: BookOpen,
  song: Music,
  question: Hand,
  newhere: DoorOpen,
  notice: Megaphone,
  events: CalendarDays,
  birthdays: Cake,
  giving: HandHeart,
  closing: Sunset,
  text: Type,
  image: ImageIcon,
  video: Film,
};

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const twelve = (h: number, m: number) => `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;

/** "2026-11-29T10:30:00" → "Sun 29 Nov · 10:30 am". */
export function eventWhen(iso: string, allDay: boolean): string {
  const d = new Date(iso);
  const day = `${DAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return allDay ? day : `${day} · ${twelve(d.getHours(), d.getMinutes())}`;
}

/** Everything the slides read besides themselves. */
export type DeckData = {
  church: string;
  live: Live | null;
  events: DeckEvent[];
  birthdays: DeckBirthday[];
  giving: DeckGiving | null;
  nextService: DeckNextService | null;
  start: string;
  /** Initials instead of photos on the birthdays slide. */
  initials: boolean;
};

/** Slides whose words are theirs to keep. */
export const FIXED: Kind[] = ["welcome", "countdown", "image", "video"];

/** Drawn from the open service, so only a deck reading that service can. */
const FROM_SERVICE: Kind[] = ["code", "room", "message", "question"];

/** A slide as a deck draws it, from what the screen says about it. */
export function slideFromRow(row: DeckRow, data: { live: Live | null; notices: DeckNotice[] }): Slide {
  const base: Slide = { id: row.id, kind: (row.kind in ICON ? row.kind : "text") as Kind, title: row.title, summary: row.summary, heading: row.heading, body: row.body, lines: row.lines, media: row.media };
  const asTitle: Slide = { ...base, kind: "text", body: row.body ?? row.summary };
  if (FROM_SERVICE.includes(base.kind) && !data.live) return asTitle;
  if (row.kind === "message" && !data.live?.sermon) return asTitle;
  if (row.kind === "question") {
    const prompt = data.live?.prompts?.find((p) => `q:${p.id}` === row.id);
    return prompt ? { ...base, prompt } : asTitle;
  }
  if (row.kind === "notice") {
    const notice = data.notices.find((n) => `notice:${n.id}` === row.id);
    return notice ? { ...base, notice } : asTitle;
  }
  return base;
}

export function SlideCanvas({ slide, appearance, data, dir = "next", playing = false }: {
  slide: Slide; appearance: PresentationStyle; data: DeckData; dir?: "next" | "prev"; playing?: boolean;
}) {
  return (
    <>
      <PresentationBackdrop appearance={appearance} art={slide.kind === "welcome" || slide.kind === "closing"} />
      <div className="presenter-slide" data-media={slide.media ? "" : undefined} style={slide.media ? undefined : { transform: `scale(${appearance.textSize / 100})`, width: `${10000 / appearance.textSize}%`, maxHeight: `${8500 / appearance.textSize}cqh` }} data-dir={dir}>
        {slide.kind === "welcome" ? <WelcomeSlide church={data.church} /> : slide.kind === "countdown" ? <CountdownSlide start={data.start} /> : slide.media ? <MediaSlide slide={slide} media={slide.media} playing={playing} /> : (appearance.title || appearance.subtitle) ? (
          <div className="ps ps-editorial"><h1>{appearance.title || slide.title}</h1>{appearance.subtitle && <p>{appearance.subtitle}</p>}</div>
        ) : <>
        {slide.kind === "code" && data.live && <CodeSlide live={data.live} />}
        {slide.kind === "room" && data.live && <RoomSlide live={data.live} />}
        {slide.kind === "message" && data.live?.sermon && <MessageSlide sermon={data.live.sermon} />}
        {(slide.kind === "scripture" || slide.kind === "song") && <WordsSlide slide={slide} />}
        {slide.kind === "question" && slide.prompt && <QuestionSlide prompt={slide.prompt} />}
        {slide.kind === "newhere" && <NewHereSlide live={data.live} />}
        {slide.kind === "notice" && slide.notice && <NoticeSlide notice={slide.notice} />}
        {slide.kind === "events" && <EventsSlide events={data.events} />}
        {slide.kind === "birthdays" && <BirthdaysSlide people={data.birthdays} initials={data.initials} />}
        {slide.kind === "giving" && data.giving && <GivingSlide giving={data.giving} />}
        {slide.kind === "closing" && <ClosingSlide next={data.nextService} />}
        {slide.kind === "text" && <div className="ps ps-editorial"><h1>{slide.title}</h1>{slide.body && <p>{slide.body}</p>}</div>}
        </>}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* slides                                                              */
/* ------------------------------------------------------------------ */

/** One word, as large as the wall allows, under the church's name. */
function WelcomeSlide({ church }: { church: string }) {
  return (
    <div className="ps ps-center">
      <p className="ps-kicker">{church}</p>
      <p className="ps-welcome">Welcome</p>
    </div>
  );
}

/** A reading or a song: a few lines, large, the reference or title above. */
function WordsSlide({ slide }: { slide: Slide }) {
  return (
    <div className={`ps ${slide.kind === "song" ? "ps-center" : ""}`}>
      {slide.heading ? <p className="ps-kicker">{slide.heading}</p> : <p className="ps-kicker ps-kicker-quiet">{slide.title}</p>}
      <div className={slide.kind === "song" ? "ps-lyrics" : "ps-scripture"}>
        {(slide.lines ?? []).map((line, i) => (
          <p key={i}>
            {line.n != null && <sup>{line.n}</sup>}
            {line.text}
          </p>
        ))}
      </div>
    </div>
  );
}

/** One notice, the whole of it, large enough to read from the back. */
function NoticeSlide({ notice }: { notice: DeckNotice }) {
  return (
    <div className="ps">
      <p className="ps-kicker">Notice</p>
      <p className="ps-title">{notice.title}</p>
      {notice.content && <p className="ps-notice-full">{notice.content}</p>}
    </div>
  );
}

/** The next two weeks, in order: when, what, where. */
function EventsSlide({ events }: { events: DeckEvent[] }) {
  return (
    <div className="ps">
      <p className="ps-kicker">Coming up</p>
      <ul className="ps-events">
        {events.slice(0, 5).map((e) => (
          <li key={e.id}>
            <span className="ps-event-when">{eventWhen(e.startsAt, e.allDay)}</span>
            <span className="ps-event-title">{e.title}</span>
            {e.location && <span className="ps-event-where">{e.location}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** How big each day's circles are, nearest first. */
const DAY_SIZES = [1, 0.8, 0.7, 0.62, 0.56, 0.52, 0.49];

/**
 * The week's birthdays as one round group of faces: the nearest day in
 * the middle and biggest, the rest on rings round it, later and smaller
 * as they go out. Photos alone, no names written; an age or a surname
 * never reaches the wall. Somebody whose day is today wears a ring of dots.
 */
function BirthdaysSlide({ people, initials }: { people: DeckBirthday[]; initials: boolean }) {
  const sorted = [...people].sort((a, b) => a.on.localeCompare(b.on));
  const days = [...new Set(sorted.map((p) => p.on))];
  const first = sorted.filter((p) => p.on === days[0]).length;
  const { circles, radius } = rings(sorted.map((p) => DAY_SIZES[Math.min(days.indexOf(p.on), DAY_SIZES.length - 1)]), first, 0.2);
  const whole = radius * (people.length > 1 ? 1.05 : 1.4);
  const pct = (n: number) => Math.round((n / (2 * whole)) * 10000) / 100;
  return (
    <div className="ps ps-center">
      <p className="ps-title">Happy birthday</p>
      <ul className="ps-faces">
        {sorted.map((person, i) => {
          const { x, y, r } = circles[i];
          const size = pct(2 * r);
          return (
            <li key={`${person.name}-${i}`} style={{ left: `${pct(x - r + whole)}%`, top: `${pct(y - r + whole)}%`, width: `${size}%`, height: `${size}%`, fontSize: `${Math.round(size * 13) / 100}cqw`, animationDelay: `${150 + i * 50}ms` }}>
              <Face person={person} initials={initials} />
              {person.today && <svg className="ps-face-today" viewBox="0 0 100 100" aria-hidden><circle cx="50" cy="50" r="48" pathLength="36" /></svg>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Their photo, or their initial where there is none, it will not load, or the church prefers it. */
function Face({ person, initials }: { person: DeckBirthday; initials: boolean }) {
  const [broken, setBroken] = useState(false);
  return person.avatar && !broken && !initials ? (
    // eslint-disable-next-line @next/next/no-img-element -- served by the API; no loader to configure
    <img src={person.avatar} alt={person.name} onError={() => setBroken(true)} />
  ) : (
    <span className="ps-face-initial" role="img" aria-label={person.name}>{person.name[0]?.toUpperCase()}</span>
  );
}

/** YouTube's privacy-enhanced player and nothing else, whatever was sent. */
const YOUTUBE = /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{6,20}$/;

/**
 * A picture, whole, or a video. A video loads nothing until Play is
 * pressed on the control deck: that press is the yes the consent gate
 * asks for anywhere else.
 */
function MediaSlide({ slide, media, playing }: { slide: Slide; media: DeckMedia; playing: boolean }) {
  const film = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = film.current;
    if (!video || !playing) return;
    // A window nobody has pressed may only play without sound.
    video.play().catch(() => { video.muted = true; video.play().catch(() => {}); });
  }, [playing]);
  if (media.kind === "image") {
    // eslint-disable-next-line @next/next/no-img-element -- served by the API; no loader to configure
    return <img src={media.url} alt={slide.title} className="ps-media" />;
  }
  if (playing && media.kind === "youtube" && YOUTUBE.test(media.url)) {
    return <iframe src={`${media.url}?autoplay=1&rel=0`} title={slide.title} className="ps-media" allow="autoplay; encrypted-media; fullscreen" />;
  }
  if (playing && media.kind === "video") return <video ref={film} src={media.url} className="ps-media" playsInline />;
  return <div className="ps ps-center"><span className="ps-play" aria-hidden><Play /></span><p className="ps-title">{slide.title}</p></div>;
}

/** How to give, from the church's own phone, website and email. */
function GivingSlide({ giving }: { giving: DeckGiving }) {
  const ways = [
    giving.phone && { label: "Phone", value: giving.phone },
    giving.website && { label: "Online", value: giving.website.replace(/^https?:\/\//, "").replace(/\/$/, "") },
    giving.email && { label: "Email", value: giving.email },
  ].filter((w): w is { label: string; value: string } => Boolean(w));
  return (
    <div className="ps">
      <p className="ps-title">Thank you for giving</p>
      <ul className="ps-ways">
        {ways.map((w) => (
          <li key={w.label}>
            <span className="ps-way-label">{w.label}</span>
            <span className="ps-way-value">{w.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** For anyone here the first time: a welcome, and the code. */
function NewHereSlide({ live }: { live: Live | null }) {
  const code = live?.is_open && live.code ? live.code.toUpperCase() : "";
  return (
    <div className="ps ps-center">
      <p className="ps-kicker">New here?</p>
      <p className="ps-title">You are welcome.</p>
      {code ? (
        <div className="ps-code ps-code-small">
          <DotNumeral value={code} label={`Check-in code ${code}`} />
        </div>
      ) : (
        <p className="ps-lede">Say hello at the welcome desk.</p>
      )}
    </div>
  );
}

/** The send-off, and when to come back. */
function ClosingSlide({ next }: { next: DeckNextService | null }) {
  return (
    <div className="ps ps-center">
      <p className="ps-welcome">Go in peace</p>
      {next && (
        <p className="ps-lede">
          See you at {next.title}, {eventWhen(next.startsAt, false)}
        </p>
      )}
      <p className="ps-foot">The LORD bless thee, and keep thee. <span className="ps-cite">Numbers 6:24</span></p>
    </div>
  );
}

function CountdownSlide({ start }: { start: string }) {
  const numeral = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const [h, m] = start.split(":").map(Number);
    const tick = () => {
      const now = new Date();
      const target = new Date(now);
      target.setHours(h, m, 0, 0);
      const left = Math.max(0, Math.round((target.getTime() - now.getTime()) / 1000));
      // Under an hour the clock is minutes and seconds; past it, hours and
      // minutes. The accessible label names the units without a visible caption.
      const hours = left >= 3600;
      const a = hours ? Math.floor(left / 3600) : Math.floor(left / 60);
      const b = hours ? Math.floor((left % 3600) / 60) : left % 60;
      const text = `${String(Math.min(a, 99)).padStart(2, "0")}:${String(b).padStart(2, "0")}`;
      if (numeral.current) paintNumeral(numeral.current, text);
      numeral.current?.setAttribute("aria-label", left === 0 ? "Service starting" : `${a} ${hours ? "hours" : "minutes"}, ${b} ${hours ? "minutes" : "seconds"} until the service begins`);
    };
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [start]);

  return (
    <div className="ps ps-center">
      <div className="ps-countdown">
        <DotNumeral ref={numeral} value="00:00" template="00:00" label="Time until the service begins" />
      </div>
    </div>
  );
}

function CodeSlide({ live }: { live: Live }) {
  const code = (live.code ?? "").toUpperCase();
  return (
    <div className="ps ps-center">
      <p className="ps-kicker">{live.is_open ? "Check in on Christli" : "Check-in has closed"}</p>
      {code && live.is_open ? (
        <>
          <div className="ps-code">
            <DotNumeral value={code} label={`Check-in code ${code}`} />
          </div>
        </>
      ) : (
        <p className="ps-title">Welcome.</p>
      )}
    </div>
  );
}

function RoomSlide({ live }: { live: Live }) {
  return (
    <div className="ps ps-room-scene">
      <TheatreRoom present={live.present ?? 0} expected={live.expected ?? 0} where="" presentation />
    </div>
  );
}

function MessageSlide({ sermon }: { sermon: NonNullable<Live["sermon"]> }) {
  return (
    <div className="ps ps-center">
      <p className="ps-title">{sermon.title}</p>
      {(sermon.scripture_reference || sermon.preacher_name || sermon.series) && (
        <p className="ps-lede">{[sermon.scripture_reference, sermon.preacher_name, sermon.series].filter(Boolean).join(" · ")}</p>
      )}
    </div>
  );
}

function QuestionSlide({ prompt }: { prompt: Prompt }) {
  const total = prompt.options.reduce((sum, o) => sum + (o.count ?? 0), 0);
  const top = Math.max(0, ...prompt.options.map((o) => o.count ?? 0));
  return (
    <div className="ps">
      <p className="ps-kicker">
        {prompt.is_open ? (
          <>
            <span className="presenter-live" /> Answer on your phone
          </>
        ) : (
          "The room said"
        )}
      </p>
      <p className="ps-question">{prompt.question}</p>
      <ul className="ps-options">
        {prompt.options.map((o, i) => {
          const n = o.count ?? 0;
          const share = total ? Math.round((n / total) * 100) : 0;
          return (
            <li key={i} data-lead={n > 0 && n === top ? "" : undefined}>
              <span className="ps-option-bar" style={{ width: `${share}%` }} />
              <span className="ps-option-label">{o.label}</span>
              <span className="ps-option-figure tnum">
                {share}%
              </span>
            </li>
          );
        })}
      </ul>
      <p className="ps-foot">
        {total} {total === 1 ? "answer" : "answers"}
      </p>
    </div>
  );
}
