"use client";

/**
 * When somewhere meets: light the days, then give each its times off the
 * clock. As many times a day as there are services.
 *
 * It posts one line of text, the shape the record has always kept
 * (`lib/service-times.ts`). Text that was typed by hand and cannot be
 * read into days and times is shown, and posted back untouched, until
 * somebody picks something over it.
 */

import { Plus, X } from "lucide-react";
import { useRef, useState } from "react";

import { ClockFace } from "@/components/ui/clock";
import { Popover } from "@/components/ui/popover";
import {
  clockLabel, DAY_NAME, readPlan, TIMES_MAX, WEEK, writePlan, type Day, type Plan,
} from "@/lib/service-times";

/** The time being set: a new one on a day, or an old one (`was`). */
type Pick = { day: Day; was: string | null; value: string; touched: boolean };

/** A sensible first face: two hours after the day's last service. */
function after(times: string[]): string {
  const last = times[times.length - 1];
  if (!last) return "09:00";
  const [h, m] = last.split(":").map(Number);
  return `${String(Math.min(h + 2, 23)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function MeetingTimes({
  label,
  name,
  defaultValue = "",
  error,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  error?: string;
}) {
  const [plan, setPlan] = useState<Plan>(() => readPlan(defaultValue) ?? new Map());
  const [touched, setTouched] = useState(false);
  const [pick, setPick] = useState<Pick | null>(null);
  const [full, setFull] = useState(false);
  const anchor = useRef<HTMLElement | null>(null);

  const unread = !touched && defaultValue.trim() !== "" && readPlan(defaultValue) === null;
  const posted = touched ? writePlan(plan) : defaultValue;

  /** Keeps a change unless the record cannot hold it. */
  function keep(next: Plan) {
    const over = writePlan(next).length > TIMES_MAX;
    setFull(over);
    if (over) return;
    setPlan(next);
    setTouched(true);
  }

  function toggle(day: Day) {
    const next = new Map(plan);
    if (next.has(day)) next.delete(day);
    else next.set(day, []);
    hold(null);
    keep(next);
  }

  function drop(day: Day, time: string) {
    const next = new Map(plan);
    next.set(day, (next.get(day) ?? []).filter((t) => t !== time));
    keep(next);
  }

  // The pick is kept beside the state: "Done" comes in the same press as
  // the last change, before a render, and needs the latest of it.
  const latest = useRef<Pick | null>(null);

  function hold(next: Pick | null) {
    latest.current = next;
    setPick(next);
  }

  function open(event: React.MouseEvent<HTMLElement>, day: Day, was: string | null) {
    anchor.current = event.currentTarget;
    hold({ day, was, value: was ?? after(plan.get(day) ?? []), touched: false });
  }

  function commit(chosen: Pick) {
    const next = new Map(plan);
    const times = (next.get(chosen.day) ?? []).filter((t) => t !== chosen.was && t !== chosen.value);
    next.set(chosen.day, [...times, chosen.value].sort());
    keep(next);
    hold(null);
  }

  // Closing keeps what was chosen: somebody who set the hour and then
  // pressed elsewhere meant that hour.
  function close() {
    const now = latest.current;
    if (now?.touched) commit(now);
    else hold(null);
  }

  return (
    <div className="gather" role="group" aria-label={label}>
      <input type="hidden" name={name} value={posted} />

      <p className="gather-label">{label}</p>
      <div className="gather-days">
        {WEEK.map((day) => (
          <button
            key={day}
            type="button"
            className="gather-day"
            aria-pressed={plan.has(day)}
            aria-label={DAY_NAME[day]}
            onClick={() => toggle(day)}
          >
            {day}
          </button>
        ))}
      </div>

      {unread && (
        <p className="gather-note">
          Typed as “{defaultValue}”. It stays as it is until you pick days and times here, which replace it.
        </p>
      )}

      {plan.size > 0 && (
        <ul className="gather-list">
          {WEEK.filter((d) => plan.has(d)).map((day) => {
            const times = plan.get(day)!;
            return (
              <li key={day} className="gather-row">
                <span className="gather-name">{DAY_NAME[day]}</span>
                <span className="gather-times">
                  {times.map((time) => (
                    <span key={time} className="gather-time">
                      <button type="button" className="tnum" onClick={(e) => open(e, day, time)}
                              aria-label={`Change ${DAY_NAME[day]} ${clockLabel(time)}`}>
                        {clockLabel(time)}
                      </button>
                      <button type="button" className="gather-drop" onClick={() => drop(day, time)}
                              aria-label={`Remove ${DAY_NAME[day]} ${clockLabel(time)}`}>
                        <X className="h-3 w-3" aria-hidden />
                      </button>
                    </span>
                  ))}
                  <button type="button" className="gather-add" onClick={(e) => open(e, day, null)}
                          aria-label={`Add a time on ${DAY_NAME[day]}`}>
                    <Plus className="h-3 w-3" aria-hidden />
                    {times.length ? "Another" : "Add a time"}
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {plan.size === 0 && !unread && <p className="gather-note">Pick the days it meets.</p>}
      {full && <p className="gather-note" style={{ color: "var(--ruby)" }}>That is as many times as the record holds.</p>}
      {error && <p className="gather-note" style={{ color: "var(--ruby)" }}>{error}</p>}

      <Popover open={pick !== null} onClose={close} anchor={anchor} width={256}>
        {pick && (
          <ClockFace
            value={pick.value}
            onChange={(value) => hold({ ...pick, value, touched: true })}
            onDone={() => {
              // Done on an untouched new time still adds the one shown.
              commit(latest.current ?? pick);
              anchor.current?.focus();
            }}
          />
        )}
      </Popover>
    </div>
  );
}

/**
 * The one day a cell or a team meets on: the same seven days, one of
 * them lit. Pressing the lit one again leaves it unsettled.
 */
export function DayField({
  label,
  name,
  defaultValue = "",
}: {
  label: string;
  name: string;
  /** The API's spelling: "tuesday". */
  defaultValue?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  return (
    <div className="gather" role="group" aria-label={label}>
      <input type="hidden" name={name} value={value} />
      <p className="gather-label">{label}</p>
      <div className="gather-days">
        {WEEK.map((day) => {
          const full = DAY_NAME[day].toLowerCase();
          return (
            <button
              key={day}
              type="button"
              className="gather-day"
              aria-pressed={value === full}
              aria-label={DAY_NAME[day]}
              onClick={() => setValue(value === full ? "" : full)}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
