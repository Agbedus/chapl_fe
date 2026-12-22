/**
 * What a visitor has agreed to, in one small record shared by the server
 * and the browser. Deliberately not a client module: a server page reads
 * it from the cookie to draw an embed the right way first time.
 *
 * Only two things need asking about. Everything else this site stores is
 * strictly necessary (the sign-in and church cookies, the address waiting
 * for its code, and display settings somebody chose), which the law lets
 * a site keep without consent. The two that reach a third party are:
 *
 * - `video`: sermons play in YouTube's privacy-enhanced player, which
 *   still contacts Google and may store data once it plays;
 * - `maps`: branch maps load their tiles from OpenFreeMap, which sees the
 *   visitor's address as any server does.
 *
 * The choice is kept twice, as asked: a first-party cookie the server can
 * read (`chapl_consent`), and the same record in local storage, so either
 * restores the other if one is cleared. It lasts twelve months, and a new
 * `CONSENT_VERSION` asks everyone again when what is asked changes.
 */

export const CONSENT_COOKIE = "chapl_consent";
export const CONSENT_STORAGE = "chaplConsent";
export const CONSENT_VERSION = 1;
export const CONSENT_MAX_AGE = 60 * 60 * 24 * 365;

export type Purpose = "video" | "maps";

export type Consent = {
  v: number;
  video: boolean;
  maps: boolean;
  /** ISO date the choice was made, to let it lapse after a year. */
  at: string;
  /** Set when the browser's Global Privacy Control made the choice. */
  gpc?: boolean;
};

export function parseConsent(raw: string | null | undefined): Consent | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw.startsWith("%") ? decodeURIComponent(raw) : raw) as Partial<Consent>;
    if (value?.v !== CONSENT_VERSION || typeof value.at !== "string") return null;
    const made = Date.parse(value.at);
    if (!Number.isFinite(made) || Date.now() - made > CONSENT_MAX_AGE * 1000) return null;
    return { v: value.v, video: value.video === true, maps: value.maps === true, at: value.at, gpc: value.gpc === true || undefined };
  } catch {
    return null;
  }
}

export function serializeConsent(consent: Consent): string {
  return encodeURIComponent(JSON.stringify(consent));
}

export function allows(consent: Consent | null, purpose: Purpose): boolean {
  return Boolean(consent?.[purpose]);
}
