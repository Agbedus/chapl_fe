/**
 * Circles gathered into one round group: the first `centre` of them in
 * the middle, the rest evenly spaced on rings round it, each ring
 * further out. Give the radii biggest first. Pure and repeatable.
 */
export type Placed = { x: number; y: number; r: number };

export function rings(radii: number[], centre: number, gap: number): { circles: Placed[]; radius: number } {
  // Two people are a pair, side by side, whatever their sizes.
  if (radii.length === 2) {
    const [a, b] = radii;
    const half = a + b + gap / 2;
    return { circles: [{ x: a - half, y: 0, r: a }, { x: half - b, y: 0, r: b }], radius: half };
  }
  let middle = Math.max(1, Math.min(centre, 4));
  // One or two left over would sit lopsided on a ring of their own.
  if (middle > 1 && radii.length > middle && radii.length - middle < 3) middle = 1;
  if (centre > 4) middle = 1;

  const circles: Placed[] = [];
  const ring = (items: number[], from: number, turn: number) => {
    const biggest = Math.max(...items);
    const reach = items.length > 1 ? Math.max(from, (biggest + gap / 2) / Math.sin(Math.PI / items.length)) : from;
    items.forEach((r, i) => {
      const angle = turn + (2 * Math.PI * i) / items.length;
      circles.push({ x: reach * Math.cos(angle), y: reach * Math.sin(angle), r });
    });
    return reach + biggest;
  };

  const lead = radii.slice(0, middle);
  let edge = lead.length ? ring(lead, 0, lead.length === 2 ? 0 : -Math.PI / 2) : 0;
  const rest = radii.slice(middle);

  // How many each ring could hold, then everybody shared out in that
  // proportion, so the last ring is as evenly filled as the first.
  const holds: number[] = [];
  for (let i = 0, out = edge; i < rest.length; ) {
    const r = rest[i], at = out + gap + r;
    const most = Math.max(1, Math.floor(Math.PI / Math.asin(Math.min(1, (r + gap / 2) / at))));
    holds.push(most);
    i += most;
    out = at + r;
  }
  const room = holds.reduce((a, b) => a + b, 0);
  let placed = 0, seats = 0;
  holds.forEach((most, k) => {
    seats += most;
    const upTo = k === holds.length - 1 ? rest.length : Math.round((rest.length * seats) / room);
    const items = rest.slice(placed, upTo);
    placed = upTo;
    if (!items.length) return;
    const turn = items.length === 2 ? 0 : -Math.PI / 2 + (k % 2 ? Math.PI / items.length : 0);
    edge = ring(items, edge + gap + Math.max(...items), turn);
  });
  return { circles, radius: edge };
}
