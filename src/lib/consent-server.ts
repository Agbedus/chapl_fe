import "server-only";

import { cookies } from "next/headers";

import { CONSENT_COOKIE } from "@/lib/consent";

/** The raw consent cookie, for a page that draws an embed on the server. */
export async function consentCookie(): Promise<string> {
  return (await cookies()).get(CONSENT_COOKIE)?.value ?? "";
}
