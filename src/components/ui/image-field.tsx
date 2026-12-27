"use client";

/**
 * A picture, chosen from the device rather than pasted as a link.
 *
 * The file is shrunk in the browser to what a face or a logo is ever
 * shown at, then posted as a `data:` URL in the same field a link used to
 * sit in; the API keeps it and hands back a link. Until another is
 * chosen, the field posts what was already there.
 */

import { ImageUp, Loader2, X } from "lucide-react";
import { useRef, useState } from "react";

const EDGE = 512;
/** Comfortably inside what one form post may carry. */
const ROOM = 700_000;

/** Draws the file small. A face is cropped square; a logo keeps its shape
 *  and, where it can, its see-through background. */
export async function shrink(file: File, square: boolean, edge = EDGE): Promise<string> {
  const picture = await createImageBitmap(file);
  const side = Math.min(picture.width, picture.height);
  const from = square
    ? { x: (picture.width - side) / 2, y: (picture.height - side) / 2, w: side, h: side }
    : { x: 0, y: 0, w: picture.width, h: picture.height };
  const scale = Math.min(1, edge / Math.max(from.w, from.h));

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(from.w * scale);
  canvas.height = Math.round(from.h * scale);
  const paint = canvas.getContext("2d")!;
  const draw = () =>
    paint.drawImage(picture, from.x, from.y, from.w, from.h, 0, 0, canvas.width, canvas.height);

  if (!square) {
    draw();
    const png = canvas.toDataURL("image/png");
    if (png.length <= ROOM) return png;
  }
  // JPEG has no transparency: what was clear goes white, not black.
  paint.fillStyle = "#fff";
  paint.fillRect(0, 0, canvas.width, canvas.height);
  draw();
  // A photo for the wall may need more squeezing to fit one post.
  for (const quality of [0.85, 0.7, 0.55]) {
    const jpeg = canvas.toDataURL("image/jpeg", quality);
    if (jpeg.length <= ROOM || edge <= EDGE) return jpeg;
  }
  return shrink(file, square, Math.round(edge * 0.75));
}

export function ImageField({
  label,
  name,
  defaultValue = "",
  round = false,
  hint,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  /** A person's photo: shown in a circle and cropped square. */
  round?: boolean;
  hint?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState("");
  const input = useRef<HTMLInputElement>(null);

  async function take(file: File | undefined) {
    if (!file) return;
    setWorking(true);
    setProblem("");
    try {
      setValue(await shrink(file, round));
    } catch {
      setProblem("That file could not be read as a picture. Try a JPEG or PNG.");
    }
    setWorking(false);
  }

  return (
    <fieldset>
      <legend className="pick-label">{label}</legend>
      <input type="hidden" name={name} value={value} />
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => input.current?.click()}
          aria-label={value ? `Change ${label.toLowerCase()}` : `Choose ${label.toLowerCase()}`}
          className={`grid h-16 w-16 shrink-0 place-items-center overflow-hidden border border-line
                      bg-sunk text-ink-3 hover:border-line-strong ${round ? "rounded-full" : "rounded-2xl"}`}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            void take(event.dataTransfer.files[0]);
          }}
        >
          {working ? (
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
          ) : value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className={`h-full w-full ${round ? "object-cover" : "object-contain"}`} />
          ) : (
            <ImageUp className="h-5 w-5" aria-hidden />
          )}
        </button>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => input.current?.click()}>
            {value ? "Change" : "Upload"}
          </button>
          {value && (
            <button type="button" className="btn btn-sm text-ink-3 hover:text-ink" onClick={() => setValue("")}>
              <X className="h-3.5 w-3.5" aria-hidden /> Remove
            </button>
          )}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          void take(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      {problem ? (
        <p role="alert" className="mt-1.5 text-[12px]" style={{ color: "var(--ruby)" }}>{problem}</p>
      ) : hint ? (
        <p className="mt-1.5 text-[12px] text-ink-3">{hint}</p>
      ) : null}
    </fieldset>
  );
}
