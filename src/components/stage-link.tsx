"use client";

import { Check, Copy, Loader2, QrCode, Share2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { encode } from "uqr";

import { stageLink } from "@/app/actions/deck";

/** A QR code in the product's dots; its three corners stay solid, which is what a camera looks for. */
function DotQr({ text }: { text: string }) {
  const { size, path } = useMemo(() => {
    const { data, size } = encode(text, { ecc: "M", border: 0 });
    const corner = (x: number, y: number) => (y < 7 && (x < 7 || x >= size - 7)) || (y >= size - 7 && x < 7);
    let path = "";
    data.forEach((row, y) => row.forEach((on, x) => {
      if (on && !corner(x, y)) path += `M${x + 0.04} ${y + 0.5}a.46 .46 0 1 0 .92 0a.46 .46 0 1 0 -.92 0`;
    }));
    return { size, path };
  }, [text]);
  return (
    <svg viewBox={`-4 -4 ${size + 8} ${size + 8}`} className="stage-qr" role="img" aria-label="QR code for the preacher’s screen">
      <path d={path} />
      {[[0, 0], [size - 7, 0], [0, size - 7]].map(([x, y]) => (
        <g key={`${x}:${y}`}>
          <rect x={x + 0.5} y={y + 0.5} width={6} height={6} rx={1.6} fill="none" stroke="currentColor" />
          <rect x={x + 2} y={y + 2} width={3} height={3} rx={0.9} />
        </g>
      ))}
    </svg>
  );
}

/** Gives a guest the preacher's screen: a code to scan, or the link to send. */
export function StageLinkButton({ session }: { session: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [link, setLink] = useState<{ url?: string; error?: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const open = async () => {
    setLink(null);
    dialog.current?.showModal();
    const made = await stageLink(session).catch(() => ({ token: undefined, error: "Could not reach Christli. Try again." }));
    setLink(made.token ? { url: `${window.location.origin}/stage/${made.token}` } : { error: made.error });
  };
  const url = link?.url;

  return (
    <>
      <button type="button" className="btn btn-sm btn-quiet w-full" onClick={() => void open()}><QrCode className="h-3.5 w-3.5" aria-hidden /> Link for a guest</button>
      <dialog ref={dialog} className="consent-dialog stage-link" aria-labelledby="stage-link-title" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <div className="stage-link-body">
          <header>
            <h2 id="stage-link-title">Preacher’s screen</h2>
            <button type="button" className="cd-icon" aria-label="Close" onClick={() => dialog.current?.close()}><X className="h-4 w-4" aria-hidden /></button>
          </header>
          <div className="stage-qr-box">
            {url ? <DotQr text={url} /> : link?.error ? <p role="alert">{link.error}</p> : <Loader2 className="h-5 w-5 animate-spin" aria-label="Making the link" />}
          </div>
          <p className="cd-quiet">View only. Ends when the service closes.</p>
          <div className="stage-link-actions">
            <button type="button" className="btn btn-sm btn-quiet" disabled={!url} onClick={() => { if (url) void navigator.clipboard?.writeText(url).then(() => setCopied(true)).catch(() => {}); }}>
              {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />} {copied ? "Copied" : "Copy link"}
            </button>
            {typeof navigator !== "undefined" && "share" in navigator && (
              <button type="button" className="btn btn-sm btn-primary" disabled={!url} onClick={() => { if (url) void navigator.share({ title: "Preacher’s screen", url }).catch(() => {}); }}>
                <Share2 className="h-3.5 w-3.5" aria-hidden /> Share
              </button>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
