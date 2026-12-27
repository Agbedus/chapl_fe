"use client";

import type { ReactNode } from "react";

import { Segment } from "@/components/ui/segment";
import { BACKGROUNDS, SHAPES, type PresentationStyle, type Shape } from "@/lib/presentation";

export function PresentationBackdrop({ appearance, art = true }: {
  appearance: PresentationStyle;
  /** The dot window of the Christli background; a slide with words to read goes without. */
  art?: boolean;
}) {
  const picture = BACKGROUNDS.find(b => b.id === appearance.background)?.image;
  return <div className="presentation-backdrop" aria-hidden="true">
    {picture ? <div key={picture} className="presentation-photo" style={{ backgroundImage: `url(${picture})` }} /> : art &&
      <svg className="presentation-glass" viewBox="0 0 800 600" fill="none">
        <path d="M260 560V275a140 140 0 0 1 280 0v285M400 135v425M260 310h280" stroke="currentColor" strokeWidth="1" />
        {Array.from({length: 144}, (_, i) => {
          const x = 275 + (i % 12) * 23, y = 230 + Math.floor(i / 12) * 26;
          const cross = (x > 380 && x < 420) || (y > 300 && y < 345);
          return <circle key={i} cx={x} cy={y} r={cross ? 2 : 4} fill={cross ? 'none' : ['var(--cobalt)','var(--violet)','var(--gold)','var(--teal)'][i % 4]} stroke={cross ? 'currentColor' : 'none'} style={{animationDelay: `${i % 9 * -0.7}s`}} />;
        })}
      </svg>}
    {picture && <div className="presentation-veil" />}
  </div>;
}

/** How every slide looks: background, light or dark, text size, motion. */
export function LookPanel({ appearance, onChange, children }: { appearance: PresentationStyle; onChange: (patch: Partial<PresentationStyle>) => void; children?: ReactNode }) {
  const size = (by: number) => onChange({ textSize: Math.max(80, Math.min(120, appearance.textSize + by)) });
  return (
    <div className="cd-form">
      <div className="cd-swatches" role="group" aria-label="Background">
        {BACKGROUNDS.map((b) => (
          <button type="button" key={b.id} aria-pressed={b.id === appearance.background} onClick={() => onChange({ background: b.id, mode: b.theme === "adaptive" ? "auto" : b.theme })}>
            <span className="cd-swatch" style={b.image ? { backgroundImage: `url(${b.image})` } : undefined}>
              {!b.image && <span className="presentation-dot-mark" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</span>}
            </span>
            {b.name}
          </button>
        ))}
      </div>
      <div className="cd-shapes" role="group" aria-label="Screen shape">
        {(Object.keys(SHAPES) as Shape[]).map((id) => (
          <button type="button" key={id} aria-pressed={id === appearance.aspect} aria-label={id === "auto" ? "Fill the screen" : id.replace(":", " by ")} onClick={() => onChange({ aspect: id })}>
            <span aria-hidden><i data-auto={id === "auto" ? "" : undefined} style={{ aspectRatio: SHAPES[id] ?? 1.7778 }} /></span>
            {id === "auto" ? "Fill" : id}
          </button>
        ))}
      </div>
      <div className="cd-line">
        <span>Theme</span>
        <Segment label="Theme">
          {(["auto", "light", "dark"] as const).map((mode) => (
            <button key={mode} type="button" aria-pressed={appearance.mode === mode} onClick={() => onChange({ mode })}>
              {mode === "auto" ? "Auto" : mode === "light" ? "Light" : "Dark"}
            </button>
          ))}
        </Segment>
      </div>
      <div className="cd-line">
        <span>Text size</span>
        <div className="cd-segment" role="group" aria-label="Text size">
          <button type="button" aria-label="Smaller text" disabled={appearance.textSize <= 80} onClick={() => size(-5)}>A−</button>
          <output className="tnum">{appearance.textSize}%</output>
          <button type="button" aria-label="Larger text" disabled={appearance.textSize >= 120} onClick={() => size(5)}>A+</button>
        </div>
      </div>
      <div className="cd-line">
        <span>Motion</span>
        <button type="button" role="switch" aria-checked={appearance.motion} aria-label="Motion" className="deck-switch" onClick={() => onChange({ motion: !appearance.motion })}><span /></button>
      </div>
      {children}
      <a className="cd-credit" href="/presentation/CREDITS.md" target="_blank" rel="noreferrer">Photo credits</a>
    </div>
  );
}

/** Other words for the slide on the wall, kept until they are reverted. */
export function WordsPanel({ appearance, original, onChange }: { appearance: PresentationStyle; original: string; onChange: (patch: Partial<PresentationStyle>) => void }) {
  return (
    <form
      className="cd-form"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        onChange({ title: String(data.get("title") ?? ""), subtitle: String(data.get("subtitle") ?? "") });
      }}
    >
      <label className="cd-field">Title<input className="deck-input" name="title" defaultValue={appearance.title} maxLength={200} placeholder={original} /></label>
      <label className="cd-field">Line under it<textarea className="deck-input" name="subtitle" defaultValue={appearance.subtitle} maxLength={500} rows={3} /></label>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-sm btn-primary" type="submit">Apply to this slide</button>
        {(appearance.title || appearance.subtitle) && <button className="btn btn-sm btn-quiet" type="button" onClick={() => onChange({ title: "", subtitle: "" })}>Revert to original</button>}
      </div>
    </form>
  );
}
