/**
 * Coordinates out of what somebody pastes: a pair of numbers, or a link
 * from Google Maps, Apple Maps or OpenStreetMap. Short links
 * (maps.app.goo.gl) carry no coordinates and are not followed.
 */

export type Spot = { latitude: number; longitude: number };

const N = "(-?\\d{1,3}(?:\\.\\d+)?)";

const SHAPES = [
  // Google's place links: the pin itself, which beats the view's centre.
  new RegExp(`!3d${N}!4d${N}`),
  new RegExp(`[?&](?:q|query|ll|destination|daddr)=(?:loc:)?${N},\\s*${N}`),
  new RegExp(`mlat=${N}&mlon=${N}`),
  new RegExp(`@${N},${N}`),
  new RegExp(`#map=\\d+/${N}/${N}`),
  // Just the two numbers, as a phone's map app copies them.
  new RegExp(`^\\(?\\s*${N}\\s*[, ]\\s*${N}\\s*\\)?$`),
];

export function readPlace(text: string): Spot | null {
  let plain = text.trim();
  try {
    plain = decodeURIComponent(plain);
  } catch {
    // A lone "%" in a pasted line: read it as it is.
  }
  for (const shape of SHAPES) {
    const found = plain.match(shape);
    if (!found) continue;
    const latitude = Number(found[1]);
    const longitude = Number(found[2]);
    if (Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180) return { latitude, longitude };
  }
  return null;
}
