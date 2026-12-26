import { ImageResponse } from "next/og";
import { LanternImage } from "@/lib/lantern-image";

export const alt = "Christli — one church, every branch, every name";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The six brights, light-theme values from globals.css: cobalt, violet,
// teal, emerald, gold, ruby. An image cannot read the CSS variables.
const HUES = ["#2b50e8", "#7c3aed", "#0d9ba0", "#0e9f68", "#dd8f06", "#d92142"];

/**
 * The preview a chat app shows for a link to the site: the mark, the
 * name, the line, and a row of the product's dots, one per person, a few
 * of them hollow for the people who were not there. Pages with a picture
 * of their own (a shared sermon or event) set theirs instead.
 */
export default function OpengraphImage() {
  const dots = Array.from({ length: 30 }, (_, i) => ({
    colour: HUES[Math.floor(i / 5)],
    hollow: i % 7 === 4,
  }));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#ffffff", padding: "84px 96px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <LanternImage size={104} />
          <div style={{ fontSize: 84, fontWeight: 700, letterSpacing: -3, color: "#0e1116" }}>Christli</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 58, fontWeight: 700, letterSpacing: -1.5, color: "#0e1116", lineHeight: 1.1 }}>
            One church. Every branch, every name.
          </div>
          <div style={{ fontSize: 30, color: "#4a5261" }}>
            Branches, cells, Sunday&apos;s screen, giving and care, with an app for every member.
          </div>
        </div>
        <div style={{ display: "flex", gap: 14 }}>
          {dots.map((d, i) => (
            <div
              key={i}
              style={{
                width: 22,
                height: 22,
                borderRadius: 11,
                background: d.hollow ? "#ffffff" : d.colour,
                border: `3px solid ${d.colour}`,
              }}
            />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
