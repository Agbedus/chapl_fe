"use client";

/**
 * A time, picked off a clock face.
 *
 * It replaces a list of ninety-six quarter hours, which was a scroll to
 * find 6:30 pm every single time. Here it is three presses at most: the
 * hour, the minutes (the face turns to them by itself), and am or pm.
 * The face is drawn in the product's own parts: a ring, a hairline hand
 * and a dot where it turns.
 *
 * Each face is a radio group: arrows move and choose, Enter or Space
 * chooses and moves on.
 */

import { useEffect, useRef, useState } from "react";

type Face = "hour" | "minute";

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

const two = (n: number) => String(n).padStart(2, "0");

/** Where the `i`th of twelve sits, as percentages of the face. */
function at(i: number, radius: number): { left: string; top: string } {
  const a = (i * Math.PI) / 6;
  return {
    left: `${(50 + radius * Math.sin(a)).toFixed(2)}%`,
    top: `${(50 - radius * Math.cos(a)).toFixed(2)}%`,
  };
}

export function ClockFace({
  value,
  start = "09:00",
  onChange,
  onDone,
}: {
  /** `HH:MM` on the 24-hour clock, or empty for none yet. */
  value: string;
  /** What the face shows before anything is chosen. */
  start?: string;
  onChange: (value: string) => void;
  onDone: () => void;
}) {
  const [face, setFace] = useState<Face>("hour");
  const root = useRef<HTMLDivElement>(null);

  const [h24, minute] = (value || start).split(":").map(Number);
  const pm = h24 >= 12;
  const hour = h24 % 12 === 0 ? 12 : h24 % 12;

  const set = (h: number, m: number, afternoon: boolean) =>
    onChange(`${two((h % 12) + (afternoon ? 12 : 0))}:${two(m)}`);

  const numbers = face === "hour" ? HOURS : MINUTES;
  const chosen = face === "hour" ? hour : minute;
  // A minute off the five-minute marks (typed elsewhere) still needs
  // somewhere for the hand to point and for focus to land.
  const index = face === "hour" ? HOURS.indexOf(hour) : Math.round(minute / 5) % 12;

  // Keep focus on the number in play, so the keyboard works as soon as
  // the face opens and again when it turns from hours to minutes.
  useEffect(() => {
    root.current?.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')?.focus({ preventScroll: true });
  }, [face]);

  const pick = (n: number) => (face === "hour" ? set(n, minute, pm) : set(hour, n, pm));

  function onKeyDown(event: React.KeyboardEvent) {
    const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1
      : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1
      : 0;
    if (!step) return;
    event.preventDefault();
    const next = (index + step + 12) % 12;
    pick(numbers[next]);
    root.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  }

  return (
    <div ref={root} className="clock">
      <div className="clock-read">
        <button type="button" className="clock-part tnum" aria-pressed={face === "hour"}
                aria-label={`Hour, ${hour}`} onClick={() => setFace("hour")}>
          {hour}
        </button>
        <span aria-hidden>:</span>
        <button type="button" className="clock-part tnum" aria-pressed={face === "minute"}
                aria-label={`Minutes, ${two(minute)}`} onClick={() => setFace("minute")}>
          {two(minute)}
        </button>
        <span className="clock-half" role="group" aria-label="am or pm">
          {[false, true].map((half) => (
            <button key={String(half)} type="button" aria-pressed={pm === half}
                    onClick={() => set(hour, minute, half)}>
              {half ? "pm" : "am"}
            </button>
          ))}
        </span>
      </div>

      <div className="clock-face" role="radiogroup" aria-label={face === "hour" ? "Hour" : "Minutes"}
           onKeyDown={onKeyDown}>
        <span className="clock-hand" style={{ transform: `rotate(${index * 30}deg)` }} aria-hidden />
        <span className="clock-pin" aria-hidden />
        {numbers.map((n, i) => (
          <button
            key={`${face}-${n}`}
            type="button"
            role="radio"
            aria-checked={n === chosen}
            aria-label={face === "hour" ? `${n}` : two(n)}
            tabIndex={i === index ? 0 : -1}
            className="clock-num tnum"
            style={at(i, 39)}
            onClick={() => {
              pick(n);
              if (face === "hour") setFace("minute");
              else onDone();
            }}
          >
            {face === "hour" ? n : two(n)}
          </button>
        ))}
      </div>

      <button
        type="button"
        className="btn btn-primary btn-sm w-full justify-center"
        onClick={() => {
          if (!value) onChange(`${two(h24)}:${two(minute)}`);
          onDone();
        }}
      >
        Done
      </button>
    </div>
  );
}
