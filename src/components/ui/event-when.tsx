"use client";

/**
 * When an event happens: whether it takes the whole day, when it starts
 * and ends, and whether it comes round again.
 *
 * The four belong together. An all-day event has no times to ask for; an
 * end is usually an hour or two after the start, so that is one press;
 * and "every week" is worded from the day actually chosen.
 */

import { useState } from "react";

import { DateShell, TimeShell, Value } from "@/components/ui/pickers";

const WEEKDAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const CODE = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
const NTH = ["first", "second", "third", "fourth"];

const two = (n: number) => String(n).padStart(2, "0");

/** `hours` after a date and time, rolling over midnight. */
function later(date: string, time: string, hours: number): [string, string] {
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = (time || "00:00").split(":").map(Number);
  const at = new Date(y, m - 1, d, h + hours, min);
  return [
    `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}`,
    `${two(at.getHours())}:${two(at.getMinutes())}`,
  ];
}

type Every = "" | "week" | "fortnight" | "month" | "kept";

/** Which of our choices a stored rule is; anything else is left as it is. */
function read(rule: string): Every {
  const text = rule.replace(/^RRULE:/i, "").toUpperCase();
  if (!text) return "";
  if (/^FREQ=WEEKLY(;BYDAY=[A-Z]{2})?$/.test(text)) return "week";
  if (/^FREQ=WEEKLY;INTERVAL=2(;BYDAY=[A-Z]{2})?$/.test(text)) return "fortnight";
  if (/^FREQ=MONTHLY(;BYDAY=(\+?[1-4]|-1)[A-Z]{2})?$/.test(text)) return "month";
  return "kept";
}

export function EventWhen({
  start = "",
  end = "",
  allDay = false,
  rule = "",
  error,
}: {
  start?: string;
  end?: string;
  allDay?: boolean;
  rule?: string;
  error?: string;
}) {
  const [whole, setWhole] = useState(allDay);
  const [date, setDate] = useState(start.slice(0, 10));
  const [time, setTime] = useState(start.slice(11, 16));
  const [endDate, setEndDate] = useState(end.slice(0, 10));
  const [endTime, setEndTime] = useState(end.slice(11, 16));
  const [every, setEvery] = useState<Every>(() => read(rule));
  const [moved, setMoved] = useState(false);

  const at = (d: string, t: string) => (d ? `${d}T${whole ? "00:00" : t || "00:00"}` : "");
  const starts = at(date, time);
  const ends = at(endDate, endTime);
  const backwards = Boolean(starts && ends && ends < starts);

  // The weekday, and which of that weekday in its month.
  const day = date ? new Date(`${date}T12:00:00`) : null;
  const weekday = day ? day.getDay() : null;
  const nth = day ? Math.ceil(day.getDate() / 7) : 0;
  const name = weekday === null ? "" : WEEKDAY[weekday];
  const ordinal = nth > 4 ? "last" : NTH[nth - 1];

  function ruleFor(choice: Every): string {
    // Untouched, the stored rule goes back exactly as it came.
    if (!moved && choice === read(rule)) return rule;
    if (choice === "" || weekday === null) return "";
    if (choice === "week") return `FREQ=WEEKLY;BYDAY=${CODE[weekday]}`;
    if (choice === "fortnight") return `FREQ=WEEKLY;INTERVAL=2;BYDAY=${CODE[weekday]}`;
    if (choice === "month") return `FREQ=MONTHLY;BYDAY=${nth > 4 ? -1 : nth}${CODE[weekday]}`;
    return rule;
  }

  const choices: [Every, string][] = [
    ["", "Once"],
    ["week", name ? `Every ${name}` : "Every week"],
    ["fortnight", "Every other week"],
    ["month", name ? `Monthly, ${ordinal} ${name}` : "Monthly"],
    ...(read(rule) === "kept" ? [["kept", "As already set"] as [Every, string]] : []),
  ];

  const radio = (label: string, checked: boolean, onPick: () => void, group: string) => (
    <label key={label} className="pick-item">
      {/* Named only to group them for the arrows; the inputs below post. */}
      <input type="radio" name={group} checked={checked} onChange={onPick} />
      <span>{label}</span>
    </label>
  );

  return (
    <div className="space-y-3.5">
      <input type="hidden" name="is_all_day" value={String(whole)} />
      <input type="hidden" name="recurrence_rule" value={ruleFor(every)} />

      <div className="pick-row" role="radiogroup" aria-label="How long it takes">
        {radio("Has a time", !whole, () => setWhole(false), "_timing")}
        {radio("All day", whole, () => setWhole(true), "_timing")}
      </div>

      <fieldset className="relative">
        <legend className="pick-label">Starts</legend>
        <Value name="start_date" value={starts} required />
        <div className={whole ? "" : "grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-2"}>
          <DateShell label="Date" value={date} error={error}
                     onChange={(v) => { setDate(v); setMoved(true); }} />
          {!whole && <TimeShell label="Time" value={time} onChange={setTime} />}
        </div>
        {error && <p className="mt-1.5 text-[12px]" style={{ color: "var(--ruby)" }}>{error}</p>}
      </fieldset>

      <fieldset className="relative">
        <legend className="pick-label">
          {whole ? "Last day" : "Ends"} <span className="font-normal text-ink-3">· optional</span>
        </legend>
        <Value name="end_date" value={ends} />
        <div className={whole ? "" : "grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-2"}>
          <DateShell label="Date" value={endDate}
                     onChange={(v) => { setEndDate(v); if (!v) setEndTime(""); }} />
          {!whole && <TimeShell label="Time" value={endTime}
                                onChange={(v) => { setEndTime(v); if (v && !endDate) setEndDate(date); }} />}
        </div>
        {!whole && date && time && (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {[1, 2, 3].map((hours) => {
              const [d, t] = later(date, time, hours);
              return (
                <button key={hours} type="button" className="quick" aria-pressed={d === endDate && t === endTime}
                        onClick={() => { setEndDate(d); setEndTime(t); }}>
                  {hours === 1 ? "1 hour" : `${hours} hours`}
                </button>
              );
            })}
          </div>
        )}
        {backwards && (
          <p className="mt-1.5 text-[12px]" style={{ color: "var(--ruby)" }}>It ends before it starts.</p>
        )}
      </fieldset>

      <fieldset>
        <legend className="pick-label">Repeats</legend>
        <div className="pick-row">
          {choices.map(([value, label]) =>
            radio(label, every === value, () => { setEvery(value); setMoved(true); }, "_every"))}
        </div>
      </fieldset>
    </div>
  );
}
