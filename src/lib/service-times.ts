/**
 * A branch's service times: read from the text on the record, written
 * back in one form.
 *
 * `service_times` is a line of text on the API (it was typed by hand for
 * years, and the phone and the branches table show it as it is). The
 * form now picks days and times instead, and writes them as
 *
 *     Sun 8:00 am, 10:30 am · Wed 6:30 pm
 *
 * which reads well wherever it is printed raw and which this reads back
 * exactly. The API tidies anything else it can read into the same shape
 * (`app/utils/service_times.py`, the same rules), so the two agree.
 *
 * Reading what people typed: a day is its name, short or long, singular
 * or plural ("Sun", "Sundays", "thurs."); a time needs minutes or
 * am/pm ("8:30", "8.30", "6pm", "6:30 p.m."), so the "2" in "2nd" is not
 * one; a time belongs to every day named since the last time, so "Sat &
 * Sun 9am" is both days. A time without am/pm is on the 24-hour clock.
 * Joining words (and, &, commas, dots, "at", "every") are passed over;
 * any other word means the text says something this cannot hold ("first
 * Sunday of the month"), and the whole of it is left as typed.
 *
 * Not a client module, so a server page can use it too.
 */

export const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export type Day = (typeof WEEK)[number];

export const DAY_NAME: Record<Day, string> = {
  Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday",
  Fri: "Friday", Sat: "Saturday", Sun: "Sunday",
};

/** Day → its times on the 24-hour clock ("08:00"), in order. A day with
 *  no times meets at a time nobody wrote down. */
export type Plan = Map<Day, string[]>;

const TOKEN =
  /\b(mon|tue|wed|thu|fri|sat|sun)(?:day|sday|nesday|rsday|urday|rs|r|s)?s?\b\.?|(\d{1,2})(?:[:.](\d{2}))?\s*([ap])\.?\s*m\b\.?|(\d{1,2})[:.](\d{2})|noon|midday|[a-z]+/gi;
const FILLER = new Set(["and", "at", "every", "on", "from", "services", "service", "s", "h", "hrs"]);

/** Reads the text, or `null` when it holds something that is not days and times. */
export function readPlan(text: string | null | undefined): Plan | null {
  if (!text?.trim()) return null;
  const plan: Plan = new Map();
  let named: Day[] = []; // days since the last time
  let timed = false;     // whether `named` has had a time yet

  for (const m of text.matchAll(TOKEN)) {
    const [whole, day, h12, m12, ap, h24, m24] = m;
    if (day) {
      const key = (day[0].toUpperCase() + day.slice(1, 3).toLowerCase()) as Day;
      if (timed) {
        named = [];
        timed = false;
      }
      named.push(key);
      if (!plan.has(key)) plan.set(key, []);
      continue;
    }
    let at: string | null = null;
    if (h12 !== undefined) {
      const h = Number(h12);
      const min = Number(m12 ?? 0);
      if (h < 1 || h > 12 || min > 59) return null;
      const hour = (h % 12) + (ap.toLowerCase() === "p" ? 12 : 0);
      at = `${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
    } else if (h24 !== undefined) {
      const h = Number(h24);
      const min = Number(m24);
      if (h > 23 || min > 59) return null;
      at = `${String(h).padStart(2, "0")}:${m24}`;
    } else if (/^(noon|midday)$/i.test(whole)) {
      at = "12:00";
    } else if (FILLER.has(whole.toLowerCase())) {
      continue;
    } else {
      return null; // a word this cannot place
    }
    if (!named.length) return null; // a time before any day
    for (const d of named) {
      const times = plan.get(d)!;
      if (!times.includes(at)) times.push(at);
    }
    timed = true;
  }

  if (!plan.size) return null;
  for (const times of plan.values()) times.sort();
  return plan;
}

/** "18:30" → "6:30 pm". */
export function clockLabel(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

/** A church's week is read from Sunday when it is written down. */
const WRITTEN: Day[] = ["Sun", ...WEEK.slice(0, 6)];

/** As many characters as the record holds. */
export const TIMES_MAX = 255;

/** The plan as the text the record keeps: "Sun 8:00 am, 10:30 am · Wed 6:30 pm". */
export function writePlan(plan: Plan): string {
  return WRITTEN.filter((d) => plan.has(d))
    .map((d) => {
      const times = plan.get(d)!;
      return times.length ? `${d} ${times.map(clockLabel).join(", ")}` : d;
    })
    .join(" · ");
}

/** How many services a week the plan holds: a day with no times counts once. */
export function servicesIn(plan: Plan): number {
  return [...plan.values()].reduce((sum, t) => sum + Math.max(1, t.length), 0);
}

/** The text tidied when it can be read, else as typed. */
export function tidyTimes(text: string | null | undefined): string | null {
  if (!text?.trim()) return null;
  const plan = readPlan(text);
  return plan ? writePlan(plan) : text.trim();
}
