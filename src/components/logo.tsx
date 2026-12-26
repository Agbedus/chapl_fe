import { LANTERN, LANTERN_SIZE } from "@/lib/lantern";

/**
 * The mark, and the name beside it.
 *
 * The mark is a lantern giving light: a frame, an arched pane of glass
 * with a flame in it, and rays all round, drawn on the same grid of dots
 * as the rest of the page (`lib/lantern.ts`). At header size the dots are
 * smaller than a pixel, so here each part is drawn solid and reads as
 * pixel art; the large renderings (home-screen icon, link preview) cut it
 * back into dots.
 *
 * The name is **real text**, not paths. It stays selectable, it is read
 * aloud correctly, it renders in whatever the display face actually is,
 * and it costs nothing. `public/logo.svg` is the flattened version for
 * places that cannot run a component — a README, an OG image.
 *
 * Colour comes from tokens, so it follows the theme toggle rather than
 * only the system setting.
 */
export function Logo({
  className = "",
  markOnly,
}: {
  className?: string;
  /** Just the lantern — for a collapsed rail or a tight header. */
  markOnly?: boolean;
}) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LanternMark
        className="h-[28px] w-[27px] shrink-0"
        label={markOnly ? "Christli" : undefined}
      />

      {!markOnly && (
        <span className="font-display text-[17px] font-semibold tracking-[-0.02em] text-ink">
          Christli
        </span>
      )}
    </span>
  );
}

export function LanternMark({ className = "", label }: { className?: string; label?: string }) {
  return (
    <svg
      viewBox={`0 0 ${LANTERN_SIZE.width} ${LANTERN_SIZE.height}`}
      className={className}
      shapeRendering="crispEdges"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path d={LANTERN.light} fill="var(--gold)" />
      <path d={LANTERN.frame} fill="var(--ink)" />
      <path d={LANTERN.glass} fill="var(--cobalt)" />
      <path d={LANTERN.flame} fill="var(--ruby)" />
      <path d={LANTERN.core} fill="var(--gold)" />
    </svg>
  );
}
