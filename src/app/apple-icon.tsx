import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/**
 * The mark as a PNG for an iPhone's home screen, which will not take the
 * SVG. The same two paths as `app/icon.svg`, cobalt on paper, with the
 * margin iOS expects around a tile it rounds itself.
 */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#ffffff" }}>
        <svg width="124" height="124" viewBox="0 0 24 24">
          <path d="M4.2 22.4V9.6a7.8 7.8 0 0 1 15.6 0v12.8a.6.6 0 0 1-.6.6H4.8a.6.6 0 0 1-.6-.6Z" fill="#2b50e8" />
          <path d="M10.7 4.9h2.6v3.3h3.1v2.6h-3.1v7.9h-2.6v-7.9H7.6V8.2h3.1Z" fill="#ffffff" />
        </svg>
      </div>
    ),
    size,
  );
}
