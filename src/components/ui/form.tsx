"use client";

import { useFormStatus } from "react-dom";
import { AlertCircle, Check, CheckCircle2, Loader2 } from "lucide-react";
import { useEffect, useState, type ReactNode, useRef } from "react";

import { ComboField, SelectField } from "@/components/ui/pickers";

/**
 * The text input's look, in one place.
 *
 * `PasswordField` is the same control with a button inside it, and had
 * to either copy this string or share it. Copies drift: the next tweak
 * to one input's focus ring would have left the password boxes looking
 * subtly different from every other field on the same screen.
 */
export const INPUT_CLASS = `w-full rounded-xl border bg-paper px-3.5 py-2.5 text-[14.5px] text-ink
  transition-colors placeholder:text-ink-3 hover:border-line-strong
  focus:border-transparent focus:outline-none focus:ring-2
  focus:ring-[var(--accent)]`;

/** "Branch · leave empty for the whole church" → "Branch". */
export function cleanPrompt(text: string): string {
  return text.split(" · ")[0].trim();
}

export function Field({
  label,
  name,
  type = "text",
  required,
  defaultValue,
  placeholder,
  autoComplete,
  error,
  hint,
  autoFocus,
  inputMode,
  example,
  icon,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  defaultValue?: string;
  placeholder?: string;
  autoComplete?: string;
  error?: string;
  hint?: string;
  autoFocus?: boolean;
  inputMode?: "text" | "numeric" | "decimal" | "email" | "tel";
  /** A concrete instance, shown after the label so the shape is obvious. */
  example?: string;
  /** Sits inside the field. Names the thing without spending a line on it. */
  icon?: ReactNode;
}) {
  /*
   * The placeholder does three jobs: names the field, shows what a real
   * answer looks like, and says whether it can be skipped.
   *
   *   Branch name · e.g. Adenta
   *   Address · optional
   *
   * A stack of label-over-input doubles the height of every form and
   * says the name twice. The label survives for screen readers as
   * `aria-label`.
   */
  // Just the name of the field. The examples and "optional" made every
  // box a sentence; a form reads cleaner as a column of single words,
  // and a required field says so when it is left empty.
  void example;
  const prompt = cleanPrompt(placeholder ?? label);

  return (
    <div className={icon ? "has-icon relative" : "relative"}>
      {icon && <span className="field-icon" aria-hidden>{icon}</span>}
      <input
        id={name}
        name={name}
        aria-label={label}
        type={type}
        required={required}
        defaultValue={defaultValue}
        placeholder={prompt}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        inputMode={inputMode}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${name}-error` : hint ? `${name}-hint` : undefined}
        className={INPUT_CLASS}
        style={{ borderColor: error ? "var(--ruby)" : "var(--line)" }}
      />
      {error ? (
        <p id={`${name}-error`} className="mt-1.5 text-[12px]" style={{ color: "var(--ruby)" }}>
          {error}
        </p>
      ) : hint ? (
        <p id={`${name}-hint`} className="mt-1.5 text-[12px] text-ink-3">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/**
 * The submit button, which also reports the result.
 *
 * Four phases, all on the button itself: **idle** (its label), **working**
 * (a spinner, and it cannot be pressed twice), **done** ("Saved", on
 * green, for a moment) and **failed** ("Not saved", on red, with a small
 * shake). Then it settles back to idle. Saying it on the button rather
 * than in a line beneath means nothing on the form moves: a confirmation
 * that pushes the button up is a button no longer where your finger was.
 *
 * Every label sits in one grid cell, so the button keeps the width of the
 * longest and swapping them never nudges what is beside it.
 *
 * Pass the action's `state` to get done and failed; without it the button
 * only knows idle and working.
 */
export function Submit({
  children,
  full = true,
  state,
  tone = "primary",
  size,
  icon,
  doneLabel = "Saved",
  failLabel = "Not saved",
  className = "",
}: {
  children: ReactNode;
  full?: boolean;
  state?: { message?: string; error?: string };
  tone?: "primary" | "quiet" | "danger";
  size?: "sm";
  /** Shown beside the label while idle. */
  icon?: ReactNode;
  doneLabel?: string;
  failLabel?: string;
  /** For a button that sits in a row of fields and must match their height. */
  className?: string;
}) {
  const { pending } = useFormStatus();
  // The result already acknowledged; done or failed shows for any newer
  // one. A result that existed when the button mounted (a form reopened
  // after its last save) counts as old news.
  const [shown, setShown] = useState<object | null>(state ?? null);
  const fresh = Boolean(state && shown !== state && !pending);
  const phase: "idle" | "working" | "done" | "failed" = pending
    ? "working"
    : fresh && state?.error
      ? "failed"
      : fresh && state?.message
        ? "done"
        : "idle";

  useEffect(() => {
    if (phase !== "done" && phase !== "failed") return;
    const timer = setTimeout(() => setShown(state ?? null), phase === "failed" ? 2200 : 1600);
    return () => clearTimeout(timer);
  }, [phase, state]);

  const glyph =
    phase === "working" ? (
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
    ) : phase === "done" ? (
      <Check className="h-4 w-4" aria-hidden />
    ) : phase === "failed" ? (
      <AlertCircle className="h-4 w-4" aria-hidden />
    ) : (
      icon
    );

  const look = tone === "primary" ? "btn-primary" : "btn-quiet";
  return (
    <button
      type="submit"
      disabled={pending}
      aria-live="polite"
      aria-busy={pending || undefined}
      data-phase={phase}
      data-tone={tone}
      className={`btn ${look} ${size === "sm" ? "btn-sm" : ""} btn-stateful ${full ? "w-full" : ""} ${className}`}
    >
      {glyph && (
        // Keyed by phase so each new icon arrives with the pop.
        <span key={phase} className="btn-glyph">{glyph}</span>
      )}
      <span className="grid">
        {(["idle", "working", "done", "failed"] as const).map((p) => (
          <span
            key={p}
            className="btn-label col-start-1 row-start-1"
            data-on={phase === p || undefined}
            aria-hidden={phase !== p}
          >
            {p === "done" ? doneLabel : p === "failed" ? failLabel : children}
          </span>
        ))}
      </span>
    </button>
  );
}

export function Notice({
  kind,
  children,
}: {
  kind: "error" | "success" | "info";
  children: ReactNode;
}) {
  const tone =
    kind === "error" ? "var(--ruby)" : kind === "success" ? "var(--emerald)" : "var(--cobalt)";
  const Icon = kind === "error" ? AlertCircle : CheckCircle2;
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className="flex items-start gap-2.5 rounded-2xl px-4 py-3.5 text-[13.5px] leading-[1.6]"
      style={{ background: `color-mix(in oklab, ${tone} 11%, transparent)`, color: tone }}
    >
      <Icon className="mt-px h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />
      <span className="min-w-0 break-words">{children}</span>
    </div>
  );
}

const RECORD_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;

/**
 * One answer from a few, all of them in view: a row of buttons that are
 * radio inputs underneath, so arrows, `required` and the posted value are
 * the browser's own. One that may be left empty is cleared by pressing
 * the chosen answer again.
 */
export function Choice({
  label,
  name,
  options,
  defaultValue = "",
  required,
  error,
  hint,
}: {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
  required?: boolean;
  error?: string;
  hint?: string;
}) {
  const chosen = useRef(defaultValue);
  return (
    <fieldset className="pick">
      <legend className="pick-label">{label}</legend>
      <div className="pick-row">
        {options.map((option) => (
          <label key={option.value} className="pick-item">
            <input
              type="radio"
              name={name}
              value={option.value}
              required={required}
              defaultChecked={option.value === defaultValue}
              onClick={(event) => {
                if (!required && chosen.current === option.value) {
                  event.currentTarget.checked = false;
                  chosen.current = "";
                } else {
                  chosen.current = option.value;
                }
              }}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
      {error ? (
        <p className="mt-1.5 text-[12px]" style={{ color: "var(--ruby)" }}>{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-[12px] text-ink-3">{hint}</p>
      ) : null}
    </fieldset>
  );
}

export function Select({
  label,
  name,
  options,
  defaultValue,
  required,
  error,
  hint,
  placeholder,
  icon,
}: {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
  required?: boolean;
  error?: string;
  hint?: string;
  placeholder?: string;
  icon?: ReactNode;
}) {
  // A handful of fixed answers is quicker pressed than opened. Records
  // (branches, sessions) keep the list: their names run long and their
  // number grows.
  if (
    options.length >= 2 && options.length <= 5 &&
    !options.some((o) => o.value === "" || RECORD_ID.test(o.value))
  ) {
    return (
      <Choice label={label} name={name} options={options} defaultValue={defaultValue}
              required={required} error={error} hint={hint} />
    );
  }
  // Past about ten options a select is a scroll, not a choice: it becomes
  // the searchable combo box, with the same props and the same posted
  // value, so no form has to know which one it got.
  if (options.length > 10) {
    return (
      <ComboField label={label} name={name} options={options} defaultValue={defaultValue}
                  required={required} error={error} hint={hint} placeholder={placeholder} icon={icon} />
    );
  }
  /*
   * The product's own dropdown, not the browser's. A field that may be
   * left empty gets a "None" at the top, which is what the native
   * select's blank first option was for.
   */
  const choices =
    required || options.some((o) => o.value === "")
      ? options
      : [{ value: "", label: "None" }, ...options];
  return (
    <SelectField label={label} name={name} options={choices} defaultValue={defaultValue ?? ""}
                 required={required} error={error} hint={hint} placeholder={placeholder} icon={icon} />
  );
}

export function Area({
  label,
  name,
  defaultValue,
  rows = 3,
  required,
  error,
  hint,
  placeholder,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  rows?: number;
  required?: boolean;
  error?: string;
  hint?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-[12.5px] font-medium text-ink-2">
        {label}
        {!required && <span className="font-normal text-ink-3"> · optional</span>}
      </label>
      <textarea
        id={name}
        name={name}
        rows={rows}
        required={required}
        defaultValue={defaultValue}
        placeholder={placeholder ? cleanPrompt(placeholder) : undefined}
        className="w-full resize-y rounded-xl border bg-paper px-3.5 py-2.5 text-[14.5px]
                   leading-[1.6] text-ink transition-colors placeholder:text-ink-3
                   hover:border-line-strong focus:border-transparent focus:outline-none
                   focus:ring-2 focus:ring-[var(--accent)]"
        style={{ borderColor: error ? "var(--ruby)" : "var(--line)" }}
      />
      {error ? (
        <p className="mt-1.5 text-[12px]" style={{ color: "var(--ruby)" }}>{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-[12px] text-ink-3">{hint}</p>
      ) : null}
    </div>
  );
}

/**
 * A labelled group of fields.
 *
 * Ten inputs in one column is a wall. Under a heading that says what the
 * group decides, the same ten become three short questions — and an
 * administrator can see at a glance which parts they may skip.
 */
export function Fieldset({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <fieldset>
      <legend className="sr-only">{title}</legend>
      <p className="fieldset-head">
        <span className="fieldset-title">{title}</span>
      </p>
      {note && <p className="mb-3 text-[11.5px] leading-[1.5] text-ink-3">{note}</p>}
      <div className="grid gap-2.5 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

/** A field that should take the whole row inside a `Fieldset`. */
export function Wide({ children }: { children: ReactNode }) {
  return <div className="sm:col-span-2">{children}</div>;
}
