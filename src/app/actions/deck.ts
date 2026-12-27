"use server";

import { api } from "@/lib/api";

/** The church's pictures for the screen at the front. The API decides who may. */
export type DeckPicture = { id: string; url: string };

export async function listDeckPictures(): Promise<DeckPicture[]> {
  const listed = await api<DeckPicture[]>("/attendance/live/pictures");
  return listed.ok ? listed.data : [];
}

export async function addDeckPicture(data: string): Promise<{ picture?: DeckPicture; error?: string }> {
  const added = await api<DeckPicture>("/attendance/live/pictures", { method: "POST", body: { data } });
  return added.ok ? { picture: added.data } : { error: added.error.detail };
}

export async function deleteDeckPicture(id: string): Promise<boolean> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return false;
  return (await api(`/attendance/live/pictures/${id}`, { method: "DELETE" })).ok;
}


/** The view-only link to a service's preacher's screen, for a guest with no account. */
export async function stageLink(session: string): Promise<{ token?: string; error?: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(session)) return { error: "Open a service first." };
  const made = await api<{ token: string }>(`/attendance/check-in/sessions/${session}/stage-link`);
  return made.ok ? { token: made.data.token } : { error: made.error.detail };
}

/** Whether a guest's link still works; null when the API could not say. */
export async function stageLinkWorks(token: string): Promise<boolean | null> {
  if (!/^[\w-]{43}$/.test(token)) return false;
  const link = await api(`/public/stage/${token}`, { auth: false, quiet: true });
  return link.ok ? true : link.error.status === 404 ? false : null;
}
