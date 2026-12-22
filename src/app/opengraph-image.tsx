import { ImageResponse } from "next/og";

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
          <svg width="96" height="96" viewBox="0 0 24 24">
            <path d="M4.2 22.4V9.6a7.8 7.8 0 0 1 15.6 0v12.8a.6.6 0 0 1-.6.6H4.8a.6.6 0 0 1-.6-.6Z" fill="#2b50e8" />
            <path d="M10.7 4.9h2.6v3.3h3.1v2.6h-3.1v7.9h-2.6v-7.9H7.6V8.2h3.1Z" fill="#ffffff" />
          </svg>
          <div style={{ fontSize: 84, fontWeight: 700, letterSpacing: -3, color: "#0e1116" }}>Christli</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 58, fontWeight: 700, letterSpacing: -1.5, color: "#0e1116", lineHeight: 1.1 }}>
            One church. Every branch, every name.
          </div>
          <div style={{ fontSize: 30, color: "#4a5261" }}>
            Branches, cells, Sundays, giving and care, with an app for every member.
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
