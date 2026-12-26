import { ImageResponse } from "next/og";
import { LanternImage } from "@/lib/lantern-image";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/**
 * The mark as a PNG for an iPhone's home screen, which will not take the
 * SVG: the lantern in dots on paper, with the margin iOS expects around
 * a tile it rounds itself.
 */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#ffffff" }}>
        <LanternImage size={146} />
      </div>
    ),
    size,
  );
}
