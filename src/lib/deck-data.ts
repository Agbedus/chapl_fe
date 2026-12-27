import type { DeckEvent, DeckGiving, DeckNotice } from "@/components/service-deck";
import { api } from "@/lib/api";
import type { Schemas } from "@/lib/generated/api";
import type { Church, Notice, Paged } from "@/lib/types";

/*
 * What the presentation needs, read once for the two pages that hold it:
 * Live service and its control deck. Server-only.
 */

type Live = Schemas["LiveService"];

/** Today in the church's own time zone, as YYYY-MM-DD. Server-only, so formatting by zone is safe. */
function dayKey(at: Date, zone?: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
  } catch {
    return at.toISOString().slice(0, 10);
  }
}

/** The time now in the church's zone, as HH:MM. */
function clockKey(at: Date, zone?: string): string {
  try {
    return new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(at);
  } catch {
    return at.toISOString().slice(11, 16);
  }
}

/** The name a deck's settings are kept under: one per service. */
export const deckScope = (churchId: string | null | undefined, church: string, session?: string) => `${churchId ?? church}:${session ?? "draft"}`;

/** Each open service's live data; one that cannot be read is left out. */
export async function loadBoards(ids: string[]): Promise<{ id: string; data: Live }[]> {
  const read = await Promise.all(
    ids.map(async (id) => {
      const r = await api<Live>(`/attendance/check-in/sessions/${id}/live`);
      return r.ok ? { id, data: r.data } : null;
    }),
  );
  return read.filter((b): b is { id: string; data: Live } => b !== null);
}

export async function loadDeck({ churchId, leader, opener, fallbackName }: {
  churchId: string | null | undefined;
  leader: boolean;
  opener: boolean;
  /** What to call the church when its own record cannot be read. */
  fallbackName: string;
}) {
  // What the deck can put on the screen besides the service itself: the
  // church's name and how to reach it (the Giving slide), its notices
  // (pinned first, a slide each, at most six), the next two weeks of
  // published events, and this week's birthdays (first names only).
  // From the start of today, not from now: a service that began at nine
  // is still today's service at ten.
  const now = new Date();
  const dayStart = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const fortnight = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  const week = new Date(now.getTime() + 6 * 24 * 60 * 60 * 1000);
  const [churchInfo, noticeList, coming, birthdayList] = leader
    ? await Promise.all([
        churchId ? api<Church>(`/churches/${churchId}`) : Promise.resolve(null),
        opener ? api<Paged<Notice>>("/communication/notices/?limit=20&sort=created_at&order=desc") : Promise.resolve(null),
        api<Schemas["EventOccurrenceList"]>(
          `/events/occurrences?start=${dayStart.toISOString().slice(0, 19)}&end=${fortnight.toISOString().slice(0, 19)}`,
        ),
        opener
          ? api<Schemas["BirthdayList"]>(`/events/birthdays?start=${now.toISOString().slice(0, 10)}&end=${week.toISOString().slice(0, 10)}`)
          : Promise.resolve(null),
      ])
    : [null, null, null, null];
  const zone = churchInfo?.ok ? churchInfo.data.timezone : undefined;
  const today = dayKey(now, zone);
  const clockNow = clockKey(now, zone);
  const occurrences = (coming?.ok ? coming.data.items : [])
    .filter((e) => e.is_published !== false && e.starts_at.slice(0, 10) >= today)
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  // The countdown follows the next thing starting today.
  const nextToday = occurrences.find(
    (e) => e.starts_at.slice(0, 10) === today && !e.is_all_day && e.starts_at.slice(11, 16) >= clockNow,
  );
  const deckNotices: DeckNotice[] = (noticeList?.ok ? noticeList.data.items : [])
    .filter((n) => n.is_active !== false && (!n.expires_at || new Date(n.expires_at) > now))
    .sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned))
    .slice(0, 6)
    .map((n) => ({ id: n.id, title: n.title, content: n.content, pinned: Boolean(n.is_pinned) }));
  const deckEvents: DeckEvent[] = occurrences
    .filter((e) => e.starts_at.slice(0, 16) >= `${today}T${clockNow}` || e.is_all_day)
    .slice(0, 5)
    .map((e, i) => ({
      id: `${e.event_id}-${i}`,
      title: e.title,
      startsAt: e.starts_at,
      allDay: Boolean(e.is_all_day),
      location: e.location ?? null,
    }));
  const churchName = churchInfo?.ok ? churchInfo.data.name : fallbackName;
  // On a wall in front of everyone: a face and a first name — no age, no
  // surname, no number. Soonest first, so the cap drops the furthest off.
  const deckBirthdays = (birthdayList?.ok ? birthdayList.data.items : [])
    .map((b) => ({ name: b.full_name.trim().split(/\s+/)[0], avatar: b.avatar_url ?? null, on: b.on, today: b.on === today }))
    .filter((b) => b.name)
    .sort((a, b) => a.on.localeCompare(b.on))
    .slice(0, 24);
  const deckGiving: DeckGiving | null = churchInfo?.ok && (churchInfo.data.contact_phone || churchInfo.data.contact_email || churchInfo.data.website)
    ? { phone: churchInfo.data.contact_phone ?? null, email: churchInfo.data.contact_email ?? null, website: churchInfo.data.website ?? null }
    : null;
  // The next service that has not started: the Closing slide's "see you".
  const upcomingService = occurrences.find(
    (e) => e.event_type === "service" && !e.is_all_day && e.starts_at.slice(0, 16) > `${today}T${clockNow}`,
  );
  const deckNextService = upcomingService ? { title: upcomingService.title, startsAt: upcomingService.starts_at } : null;

  return {
    deck: {
      church: churchName,
      notices: deckNotices,
      events: deckEvents,
      birthdays: deckBirthdays,
      giving: deckGiving,
      nextService: deckNextService,
      defaultStart: nextToday?.starts_at.slice(11, 16),
    },
    occurrences,
    today,
    clockNow,
  };
}
