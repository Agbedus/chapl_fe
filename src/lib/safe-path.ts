/**
 * Where `?next=` may send someone after signing in: a path on this site,
 * or nothing.
 *
 * `//evil.example` and `/\evil.example` are other sites to a browser, and
 * so is `/<tab>/evil.example`, because browsers strip tabs and newlines
 * from a URL before they read it. Any control character or backslash
 * refuses the whole value rather than trying to clean it.
 */
export function safePath(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
  for (let i = 0; i < next.length; i++) {
    const code = next.charCodeAt(i);
    if (code < 0x20 || code === 0x7f || code === 0x5c) return null;
  }
  return next;
}
