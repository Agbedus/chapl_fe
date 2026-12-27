"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";

import { rings } from "@/lib/cluster";
import { gsap, useGSAP } from "@/components/landing/motion";
import { DotNumeral } from "@/components/landing/dot-numeral";
import { Stopped } from "@/components/landing/stop";

const CODE = "K7M2QX";
const COUNTDOWN = 5 * 60;
/** The room on the screen: 96 seats, 78 of them filled, in a scattered order. */
const SEATS = 96;
const EMPTY = new Set([3, 9, 14, 22, 27, 31, 38, 44, 50, 57, 61, 66, 70, 77, 83, 88, 91, 95]);
const MOMENTS = ["Let us pray", "Worship", "Offering", "Testimonies"] as const;

type Kind =
  | "welcome"
  | "countdown"
  | "code"
  | "room"
  | "new"
  | "message"
  | "reading"
  | "songs"
  | "question"
  | "notice"
  | "coming"
  | "birthdays"
  | "peace"
  | "title";

type Slide = { id: string; kind: Kind; label: string };

/** The run of service as Christli builds it from the week. */
const RUN: Slide[] = [
  { id: "welcome", kind: "welcome", label: "Welcome" },
  { id: "countdown", kind: "countdown", label: "Countdown" },
  { id: "code", kind: "code", label: "Check-in code" },
  { id: "room", kind: "room", label: "The room" },
  { id: "new", kind: "new", label: "New here?" },
  { id: "message", kind: "message", label: "Today's message" },
  { id: "reading", kind: "reading", label: "Reading" },
  { id: "songs", kind: "songs", label: "Songs" },
  { id: "question", kind: "question", label: "Question" },
  { id: "notice", kind: "notice", label: "Notice" },
  { id: "coming", kind: "coming", label: "Coming up" },
  { id: "birthdays", kind: "birthdays", label: "Birthdays" },
  { id: "peace", kind: "peace", label: "Go in peace" },
];

/* The week's birthdays, nearest first and biggest, as the screen groups them. */
const FACE_NAMES = ["Ama", "Kojo", "Efua", "Nana"];
const FACES = rings([1, 0.8, 0.69, 0.61], 1, 0.08);
/** A place in the group as a percentage, rounded so server and browser agree. */
const share = (n: number, from = FACES.radius) =>
  `${Math.round(((n + from) / (FACES.radius * 2)) * 1000) / 10}%`;

function clock(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * The leader's side of Sunday: the screen at the front and the remote in
 * their hand. Pressing Next on the remote moves the screen, a slide in
 * the list jumps to it, and the moments add a title slide after the one
 * showing, as the studio does. Nothing leaves the page.
 */
export function RunOfService() {
  const root = useRef<HTMLElement>(null);
  const [run, setRun] = useState<Slide[]>(RUN);
  const [at, setAt] = useState(0);
  const [blank, setBlank] = useState(false);
  const [left, setLeft] = useState(COUNTDOWN);

  const slide = run[at];
  const next = run[at + 1];

  // The countdown runs only while it is on the screen.
  useEffect(() => {
    if (slide.kind !== "countdown") return;
    const timer = window.setInterval(() => setLeft((s) => (s > 0 ? s - 1 : COUNTDOWN)), 1000);
    return () => window.clearInterval(timer);
  }, [slide.kind]);

  useGSAP(
    () => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.fromTo(
        "[data-svc]",
        { autoAlpha: 0, y: reduce ? 0 : 24 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.8,
          ease: "expo.out",
          stagger: 0.08,
          scrollTrigger: { trigger: "[data-svc-grid]", start: "top 82%" },
        },
      );
    },
    { scope: root },
  );

  const go = (index: number) => {
    setBlank(false);
    setAt(Math.max(0, Math.min(run.length - 1, index)));
  };

  const add = (title: (typeof MOMENTS)[number]) => {
    const id = `title-${title}`;
    if (run.some((s) => s.id === id)) return;
    setRun([...run.slice(0, at + 1), { id, kind: "title", label: title }, ...run.slice(at + 1)]);
    setBlank(false);
    setAt(at + 1);
  };

  return (
    <section ref={root} id="service" className="band quiet-dots">
      <div className="frame px-4 py-20 sm:px-10 sm:py-28">
        <h2 className="head max-w-[16ch] text-[clamp(2.2rem,4.6vw,3.5rem)] text-ink">
          <Stopped>The screen at the front.</Stopped>
        </h2>
        <p className="mt-5 max-w-[36rem] text-[17px] leading-[1.6] text-ink-2">
          Christli builds the run of service from your week: the welcome, a countdown, the check-in code, the
          room filling, the message, readings and songs, the questions, notices, birthdays and a blessing to
          close. Put it on the projector and drive it from your phone.
        </p>

        <div data-svc-grid className="svc-grid mt-14">
          <div data-svc className="min-w-0">
            <div className="svc-screen" aria-live="polite" aria-label={`On the screen: ${blank ? "blank" : slide.label}`}>
              {!blank && (
                <div key={slide.id} className="svc-slide">
                  <SlideBody slide={slide} left={left} />
                </div>
              )}
            </div>

            <ol className="svc-rail" aria-label="Run of service">
              {run.map((s, i) => (
                <li key={s.id}>
                  <button
                    type="button"
                    className="svc-chip"
                    data-on={i === at ? "" : undefined}
                    data-title={s.kind === "title" ? "" : undefined}
                    aria-current={i === at ? "step" : undefined}
                    onClick={() => go(i)}
                  >
                    {s.label}
                  </button>
                </li>
              ))}
            </ol>
          </div>

          {/* The remote: what a leader holds. */}
          <div data-svc className="svc-remote">
            <p className="flex items-center gap-2 text-[12.5px] text-ink-3">
              <span className="svc-ready" aria-hidden /> Screen ready · Main hall
            </p>
            <div>
              <p className="flex items-end gap-1.5 text-[12px] text-ink-3">
                Slide <DotNumeral className="dm-inline" value={String(at + 1)} slots={2} cell="2px" label={`${at + 1}`} /> of{" "}
                <DotNumeral className="dm-inline" value={String(run.length)} slots={2} cell="2px" label={`${run.length}`} />
              </p>
              <p className="svc-now">{blank ? "Blank" : slide.label}</p>
              <p className="mt-1 text-[13px] text-ink-3">{next ? `Next: ${next.label}` : "The last slide"}</p>
            </div>
            <div className="svc-pad">
              <button type="button" className="btn btn-quiet btn-lg" onClick={() => go(at - 1)} disabled={at === 0}>
                <ChevronLeft className="h-4 w-4" strokeWidth={2.2} aria-hidden /> Back
              </button>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => go(at + 1)}
                disabled={at === run.length - 1}
              >
                Next <ChevronRight className="h-4 w-4" strokeWidth={2.2} aria-hidden />
              </button>
            </div>
            <button
              type="button"
              className="btn btn-quiet btn-sm self-start"
              aria-pressed={blank}
              onClick={() => setBlank((b) => !b)}
            >
              {blank ? "Show the slide" : "Blank the screen"}
            </button>

            <div className="mt-auto border-t border-line pt-4">
              <p className="text-[12.5px] font-medium text-ink-2">Add a slide</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {MOMENTS.map((m) => {
                  const added = run.some((s) => s.id === `title-${m}`);
                  return (
                    <button key={m} type="button" className="svc-moment" disabled={added} onClick={() => add(m)}>
                      <Plus className="h-3 w-3" strokeWidth={2.4} aria-hidden /> {m}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <ul className="ledger mt-5 md:grid-cols-3">
          {[
            {
              title: "Present on the projector",
              body: "A window of its own for the screen, full screen in one key. Ending leaves it blank, never your admin.",
            },
            {
              title: "A remote in a leader's hand",
              body: "A phone or an iPad, paired to the screen. A branch pastor drives their branch's screen and no other.",
            },
            {
              title: "Slides of your own",
              body: "A heading and a line for any moment, and today's reading in one press from the sermon's reference.",
            },
          ].map((item) => (
            <li key={item.title} className="tile tile-note" style={{ "--hue": "var(--gold)" } as React.CSSProperties}>
              <h3 className="text-[15px] font-semibold tracking-tight text-ink">{item.title}</h3>
              <p className="mt-1.5 text-[14px] leading-[1.6] text-ink-2">{item.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function SlideBody({ slide, left }: { slide: Slide; left: number }) {
  switch (slide.kind) {
    case "welcome":
      return (
        <div className="svc-center">
          <p className="svc-kicker">Grace Chapel</p>
          <p className="svc-title svc-title-xl">Welcome</p>
        </div>
      );
    case "countdown":
      return (
        <div className="svc-center">
          <div className="svc-gold">
            <DotNumeral value={clock(left)} template="00:00" cell="1.6cqw" label={`${clock(left)} to go`} />
          </div>
        </div>
      );
    case "code":
      return (
        <div className="svc-center">
          <p className="svc-kicker">Check in on Christli</p>
          <div className="svc-gold mt-[3cqw]">
            <DotNumeral value={CODE} cell="1.35cqw" label={`Code ${CODE}`} />
          </div>
        </div>
      );
    case "room":
      return (
        <div className="svc-split">
          <div>
            <div className="svc-gold">
              <DotNumeral value="412" cell="1.25cqw" label="412 in the room" />
            </div>
            <p className="svc-line mt-[1.5cqw]">of 560</p>
          </div>
          <div className="svc-seats" aria-hidden>
            {Array.from({ length: SEATS }, (_, i) => (
              <i
                key={i}
                data-on={EMPTY.has(i) ? undefined : ""}
                style={{ animationDelay: `${((i * 37) % SEATS) * 12}ms` }}
              />
            ))}
          </div>
        </div>
      );
    case "new":
      return (
        <div className="svc-center">
          <p className="svc-title">New here?</p>
          <p className="svc-line mt-[2.5cqw]">
            Check in with <b className="text-[#ffc247]">{CODE}</b>
          </p>
        </div>
      );
    case "message":
      return (
        <div className="svc-left">
          <p className="svc-kicker">Today&apos;s message</p>
          <p className="svc-title mt-[1.5cqw]">What the Upper Room Was For</p>
          <p className="svc-line mt-[2cqw]">Ps. Kwabena Asante · Acts 1:13</p>
        </div>
      );
    case "reading":
      return (
        <div className="svc-left">
          <p className="svc-kicker">Romans 12:5</p>
          <p className="svc-verse mt-[2cqw]">
            So we, being many, are one body in Christ, and every one members one of another.
          </p>
        </div>
      );
    case "songs":
      return (
        <div className="svc-left">
          <p className="svc-kicker">Worship</p>
          <ol className="svc-list mt-[2cqw]">
            <li>Amazing Grace</li>
            <li>Blessed Assurance</li>
            <li>It Is Well with My Soul</li>
          </ol>
        </div>
      );
    case "question":
      return (
        <div className="svc-left">
          <p className="svc-kicker">Ask the room</p>
          <p className="svc-title svc-title-sm mt-[1.2cqw]">Which point spoke to you?</p>
          <div className="mt-[2.4cqw] grid gap-[1.6cqw]">
            {[
              { label: "We are one body", share: 48 },
              { label: "Every gift matters", share: 31 },
              { label: "Still thinking", share: 21 },
            ].map((o) => (
              <div key={o.label}>
                <div className="flex items-end justify-between svc-small">
                  <span>{o.label}</span>
                  <DotNumeral value={`${o.share}%`} cell="0.32cqw" label={`${o.share}%`} />
                </div>
                <div className="svc-bar">
                  <i style={{ width: `${o.share}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    case "notice":
      return (
        <div className="svc-left">
          <p className="svc-kicker">Notice</p>
          <p className="svc-title svc-title-sm mt-[1.5cqw]">Youth camp registration closes Friday</p>
          <p className="svc-line mt-[2cqw]">Sign up in the app, under Events.</p>
        </div>
      );
    case "coming":
      return (
        <div className="svc-left">
          <p className="svc-kicker">Coming up</p>
          <ul className="svc-list svc-list-meta mt-[2cqw]">
            <li>
              Midweek prayer <span>Wednesday</span>
            </li>
            <li>
              Choir rehearsal <span>Thursday</span>
            </li>
            <li>
              Youth camp <span>From Friday</span>
            </li>
          </ul>
        </div>
      );
    case "birthdays":
      return (
        <div className="svc-center">
          <p className="svc-kicker">Birthdays this week</p>
          <div className="svc-faces" role="img" aria-label="Four faces, the nearest birthday the biggest">
            {FACES.circles.map((c, i) => (
              <i key={FACE_NAMES[i]} style={{ left: share(c.x - c.r), top: share(c.y - c.r), width: share(2 * c.r, 0), height: share(2 * c.r, 0) }}>
                {FACE_NAMES[i][0]}
              </i>
            ))}
          </div>
        </div>
      );
    case "peace":
      return (
        <div className="svc-center">
          <p className="svc-title">Go in peace</p>
          <p className="svc-line mt-[2.5cqw]">
            The LORD bless thee, and keep thee. <span className="opacity-60">Numbers 6:24</span>
          </p>
          <p className="svc-small mt-[4cqw] opacity-60">Next service: Sunday morning</p>
        </div>
      );
    case "title":
      return (
        <div className="svc-center">
          <p className="svc-title svc-title-xl">{slide.label}</p>
        </div>
      );
  }
}
