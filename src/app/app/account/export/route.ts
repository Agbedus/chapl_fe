import { NextResponse, type NextRequest } from "next/server";

import { api } from "@/lib/api";

/**
 * "Download my data": everything the API holds about the signed-in
 * person (`GET /users/me/export`), handed back as a file. A route rather
 * than a Server Action because a download is a navigation the browser
 * saves, not a value a component renders. Nothing is cached: `/users/me`
 * is on `api()`'s never-cache list. A failure goes back to the account
 * page with a reason, rather than saving the error as the download.
 */
export async function GET(request: NextRequest) {
  const result = await api<Record<string, unknown>>("/users/me/export");
  if (!result.ok) {
    if (result.error.status === 401) {
      return NextResponse.redirect(new URL("/signin?next=/app/account", request.url));
    }
    const reason = result.error.status === 429 ? "busy" : "failed";
    return NextResponse.redirect(new URL(`/app/account?export=${reason}#your-data`, request.url));
  }
  const day = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(result.data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="christli-my-data-${day}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
