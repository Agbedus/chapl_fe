/**
 * The mark: a lantern on a 55 x 57 grid of dots, generated from the
 * artwork (`christli-lantern-sanctuary-arch-57x57`). One path per part,
 * each a set of one-cell-tall runs, so a part is a few hundred bytes
 * rather than a few hundred circles. Drawn solid where it is small
 * (`Logo`) and cut into dots where it is large (`lanternDots`).
 *
 * The parts take the page's hues: `light` (the rays) and `core` gold,
 * `frame` ink, `glass` cobalt, `flame` ruby.
 */
export const LANTERN_SIZE = { width: 55, height: 57 } as const;

export const LANTERN = {
  light: "M27 0h1v1h-1zM26 1h3v1h-3zM17 2h3v1h-3zM26 2h3v1h-3zM35 2h3v1h-3zM16 3h4v1h-4zM26 3h3v1h-3zM35 3h4v1h-4zM17 4h4v1h-4zM34 4h4v1h-4zM17 5h4v1h-4zM34 5h4v1h-4zM10 6h2v1h-2zM18 6h3v1h-3zM34 6h3v1h-3zM43 6h2v1h-2zM9 7h3v1h-3zM18 7h4v1h-4zM33 7h4v1h-4zM43 7h3v1h-3zM8 8h5v1h-5zM19 8h3v1h-3zM33 8h3v1h-3zM42 8h5v1h-5zM9 9h5v1h-5zM19 9h3v1h-3zM33 9h3v1h-3zM41 9h5v1h-5zM10 10h5v1h-5zM19 10h3v1h-3zM33 10h3v1h-3zM40 10h5v1h-5zM11 11h4v1h-4zM20 11h3v1h-3zM32 11h3v1h-3zM40 11h4v1h-4zM12 12h4v1h-4zM20 12h1v1h-1zM34 12h1v1h-1zM39 12h4v1h-4zM4 13h1v1h-1zM13 13h4v1h-4zM38 13h4v1h-4zM50 13h1v1h-1zM3 14h4v1h-4zM14 14h3v1h-3zM38 14h3v1h-3zM48 14h4v1h-4zM3 15h5v1h-5zM15 15h2v1h-2zM38 15h2v1h-2zM47 15h5v1h-5zM3 16h7v1h-7zM16 16h1v1h-1zM38 16h1v1h-1zM45 16h7v1h-7zM5 17h6v1h-6zM44 17h6v1h-6zM7 18h6v1h-6zM42 18h6v1h-6zM9 19h5v1h-5zM41 19h5v1h-5zM11 20h4v1h-4zM40 20h4v1h-4zM13 21h2v1h-2zM40 21h2v1h-2zM0 22h4v1h-4zM51 22h4v1h-4zM0 23h8v1h-8zM47 23h8v1h-8zM0 24h12v1h-12zM43 24h12v1h-12zM0 25h14v1h-14zM41 25h14v1h-14zM8 26h6v1h-6zM41 26h6v1h-6zM8 30h6v1h-6zM41 30h6v1h-6zM0 31h14v1h-14zM41 31h14v1h-14zM0 32h12v1h-12zM43 32h12v1h-12zM0 33h8v1h-8zM47 33h8v1h-8zM0 34h4v1h-4zM51 34h4v1h-4zM13 35h1v1h-1zM41 35h1v1h-1zM11 36h3v1h-3zM41 36h3v1h-3zM9 37h5v1h-5zM41 37h5v1h-5zM7 38h6v1h-6zM42 38h6v1h-6zM5 39h6v1h-6zM44 39h6v1h-6zM3 40h7v1h-7zM45 40h7v1h-7zM3 41h5v1h-5zM47 41h5v1h-5zM3 42h4v1h-4zM48 42h4v1h-4zM4 43h1v1h-1zM13 43h1v1h-1zM41 43h1v1h-1zM50 43h1v1h-1zM12 44h1v1h-1zM42 44h1v1h-1zM11 45h2v1h-2zM42 45h2v1h-2zM10 46h3v1h-3zM42 46h3v1h-3zM9 47h5v1h-5zM41 47h5v1h-5zM8 48h5v1h-5zM42 48h5v1h-5zM9 49h3v1h-3zM43 49h3v1h-3zM10 50h2v1h-2zM18 50h3v1h-3zM26 50h3v1h-3zM34 50h3v1h-3zM43 50h2v1h-2zM17 51h4v1h-4zM26 51h3v1h-3zM34 51h4v1h-4zM17 52h4v1h-4zM26 52h3v1h-3zM34 52h4v1h-4zM16 53h4v1h-4zM26 53h3v1h-3zM35 53h4v1h-4zM17 54h3v1h-3zM26 54h3v1h-3zM35 54h3v1h-3zM26 55h3v1h-3zM27 56h1v1h-1z",
  frame: "M26 4h3v1h-3zM25 5h5v1h-5zM24 6h2v1h-2zM29 6h2v1h-2zM24 7h2v1h-2zM29 7h2v1h-2zM24 8h2v1h-2zM29 8h2v1h-2zM25 9h5v1h-5zM26 10h3v1h-3zM23 11h9v1h-9zM21 12h13v1h-13zM20 13h15v1h-15zM18 14h6v1h-6zM31 14h6v1h-6zM17 15h5v1h-5zM33 15h5v1h-5zM17 16h4v1h-4zM34 16h4v1h-4zM16 17h4v1h-4zM35 17h4v1h-4zM16 18h3v1h-3zM36 18h3v1h-3zM15 19h3v1h-3zM37 19h3v1h-3zM15 20h3v1h-3zM37 20h3v1h-3zM15 21h3v1h-3zM37 21h3v1h-3zM14 22h4v1h-4zM37 22h4v1h-4zM14 23h3v1h-3zM38 23h3v1h-3zM14 24h3v1h-3zM38 24h3v1h-3zM14 25h3v1h-3zM38 25h3v1h-3zM14 26h3v1h-3zM38 26h3v1h-3zM14 27h3v1h-3zM38 27h3v1h-3zM14 28h3v1h-3zM38 28h3v1h-3zM14 29h3v1h-3zM38 29h3v1h-3zM14 30h3v1h-3zM38 30h3v1h-3zM14 31h3v1h-3zM38 31h3v1h-3zM14 32h3v1h-3zM38 32h3v1h-3zM14 33h3v1h-3zM25 33h5v1h-5zM38 33h3v1h-3zM14 34h3v1h-3zM25 34h5v1h-5zM38 34h3v1h-3zM14 35h3v1h-3zM25 35h5v1h-5zM38 35h3v1h-3zM14 36h3v1h-3zM25 36h5v1h-5zM38 36h3v1h-3zM14 37h3v1h-3zM25 37h5v1h-5zM38 37h3v1h-3zM14 38h3v1h-3zM25 38h5v1h-5zM38 38h3v1h-3zM14 39h3v1h-3zM25 39h5v1h-5zM38 39h3v1h-3zM14 40h3v1h-3zM25 40h5v1h-5zM38 40h3v1h-3zM14 41h3v1h-3zM25 41h5v1h-5zM38 41h3v1h-3zM14 42h27v1h-27zM14 43h27v1h-27zM13 44h29v1h-29zM13 45h29v1h-29zM13 46h29v1h-29zM16 47h23v1h-23zM16 48h23v1h-23zM16 49h23v1h-23z",
  glass: "M24 14h7v1h-7zM22 15h11v1h-11zM21 16h13v1h-13zM20 17h15v1h-15zM19 18h17v1h-17zM18 19h9v1h-9zM28 19h9v1h-9zM18 20h9v1h-9zM28 20h9v1h-9zM18 21h8v1h-8zM29 21h8v1h-8zM18 22h8v1h-8zM29 22h8v1h-8zM17 23h8v1h-8zM30 23h8v1h-8zM17 24h8v1h-8zM30 24h8v1h-8zM17 25h7v1h-7zM31 25h7v1h-7zM17 26h7v1h-7zM31 26h7v1h-7zM17 27h7v1h-7zM31 27h7v1h-7zM17 28h7v1h-7zM31 28h7v1h-7zM17 29h8v1h-8zM30 29h8v1h-8zM17 30h9v1h-9zM29 30h9v1h-9zM17 31h10v1h-10zM28 31h10v1h-10zM17 32h10v1h-10zM28 32h10v1h-10zM17 33h8v1h-8zM30 33h8v1h-8zM17 34h8v1h-8zM30 34h8v1h-8zM17 35h8v1h-8zM30 35h8v1h-8zM17 36h8v1h-8zM30 36h8v1h-8zM17 37h8v1h-8zM30 37h8v1h-8zM17 38h8v1h-8zM30 38h8v1h-8zM17 39h8v1h-8zM30 39h8v1h-8zM17 40h8v1h-8zM30 40h8v1h-8zM17 41h8v1h-8zM30 41h8v1h-8z",
  flame: "M27 19h1v1h-1zM27 20h1v1h-1zM26 21h3v1h-3zM26 22h3v1h-3zM25 23h5v1h-5zM25 24h5v1h-5zM24 25h7v1h-7zM24 26h3v1h-3zM28 26h3v1h-3zM24 27h2v1h-2zM29 27h2v1h-2zM24 28h2v1h-2zM29 28h2v1h-2zM25 29h1v1h-1zM29 29h1v1h-1zM26 30h1v1h-1zM28 30h1v1h-1zM27 31h1v1h-1zM27 32h1v1h-1z",
  core: "M27 26h1v1h-1zM26 27h3v1h-3zM26 28h3v1h-3zM26 29h3v1h-3zM27 30h1v1h-1z",
} as const;

export type LanternPart = keyof typeof LANTERN;

/**
 * The same runs as single dots, for a mark drawn large enough that the
 * dots are visible (the home-screen icon, the link preview). Each cell
 * becomes a circle of radius `r` (in cells) centred in it.
 */
export function lanternDots(part: LanternPart, r = 0.4): string {
  let out = "";
  for (const run of LANTERN[part].matchAll(/M(\d+) (\d+)h(\d+)/g)) {
    const x0 = Number(run[1]);
    const y = Number(run[2]) + 0.5;
    for (let x = x0; x < x0 + Number(run[3]); x++) {
      const cx = x + 0.5 - r;
      out += `M${cx} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
    }
  }
  return out;
}
