import { lanternDots } from "@/lib/lantern";

/**
 * The lantern in dots, for `next/og` images (the home-screen icon, the
 * link preview), which cannot read the CSS variables: the light-theme
 * values of gold, ink, cobalt and ruby, written out.
 */
export function LanternImage({ size, r = 0.42 }: { size: number; r?: number }) {
  return (
    <svg width={size} height={Math.round((size * 57) / 55)} viewBox="0 0 55 57">
      <path d={lanternDots("light", r)} fill="#dd8f06" />
      <path d={lanternDots("frame", r)} fill="#0e1116" />
      <path d={lanternDots("glass", r)} fill="#2b50e8" />
      <path d={lanternDots("flame", r)} fill="#d92142" />
      <path d={lanternDots("core", r)} fill="#dd8f06" />
    </svg>
  );
}
