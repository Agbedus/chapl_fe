import { NextResponse } from "next/server";

import { api } from "@/lib/api";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ACTIONS = new Set(["next", "prev", "first", "last", "goto", "blank", "end", "state", "hello", "style", "screen", "rename", "resume", "undo", "edit"]);

/**
 * The deck's signals between a service's screens and remotes, passed to
 * the API with the session cookie: on the service's channel when the
 * deck has one, on the sender's own otherwise.
 *
 * A route handler, not a Server Action, on purpose: an action re-renders
 * the page it was called from, the screen reports its position after
 * every render, and the two fed each other four times a second.
 */
export async function POST(request: Request) {
  // Server Actions refuse another site's Origin on their own; a route
  // handler has to ask. The session cookie is SameSite=Lax, so this is the
  // second lock on the door, not the only one.
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host) {
    let from: string | null = null;
    try {
      from = new URL(origin).host;
    } catch {
      from = null;
    }
    // A development tunnel forwards its own Origin (DEV_ORIGINS, as in
    // next.config.ts), which is how a phone reaches the remote locally.
    const tunnels = process.env.NODE_ENV === "development"
      ? (process.env.DEV_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean)
      : [];
    if (from !== host && !(from && tunnels.includes(from))) {
      return NextResponse.json({ sent: false }, { status: 403 });
    }
  }
  // A signal is a few hundred bytes; two hundred slide titles a few KB.
  // Anything near this is not a remote, and the style object is passed on
  // to the API as it came, so it stops here.
  const LIMIT = 200_000;
  if (Number(request.headers.get("content-length") ?? 0) > LIMIT) {
    return NextResponse.json({ sent: false }, { status: 413 });
  }
  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > LIMIT) return NextResponse.json({ sent: false }, { status: 413 });
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ sent: false }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ sent: false }, { status: 400 });
  }
  if (typeof body.action !== "string" || !ACTIONS.has(body.action)) {
    return NextResponse.json({ sent: false }, { status: 400 });
  }
  const signal = {
    action: body.action,
    ...(typeof body.screenId === "string" ? { screenId: body.screenId } : {}),
    ...(typeof body.serviceKey === "string" ? { serviceKey: body.serviceKey } : {}),
    ...(typeof body.name === "string" ? { name: body.name } : {}),
    ...(typeof body.presenting === "boolean" ? { presenting: body.presenting } : {}),
    ...(typeof body.resumeSlide === "number" ? { resumeSlide: body.resumeSlide } : {}),
    ...(typeof body.canUndo === "boolean" ? { canUndo: body.canUndo } : {}),
    ...(body.style && typeof body.style === "object" && !Array.isArray(body.style) ? { style: body.style } : {}),
    ...(body.run && typeof body.run === "object" && !Array.isArray(body.run) ? { run: body.run } : {}),
    ...(body.now && typeof body.now === "object" && !Array.isArray(body.now) ? { now: body.now } : {}),
    ...(body.stage && typeof body.stage === "object" && !Array.isArray(body.stage) ? { stage: body.stage } : {}),
    ...(typeof body.runId === "string" ? { runId: body.runId } : {}),
    ...(body.want === true ? { want: true } : {}),
    ...(body.edit && typeof body.edit === "object" && !Array.isArray(body.edit) ? { edit: body.edit } : {}),
    ...(typeof body.slide === "number" ? { slide: body.slide } : {}),
    ...(typeof body.blank === "boolean" ? { blank: body.blank } : {}),
    ...(Array.isArray(body.titles) ? { titles: body.titles.slice(0, 200).map(String) } : {}),
  };
  // A service's deck goes on its channel, where the API checks the sender
  // could run it. Someone who can watch a service but not run it is
  // refused there, and their own devices still work, so they fall back.
  const sessionId = typeof body.sessionId === "string" && UUID.test(body.sessionId) ? body.sessionId : null;
  if (sessionId) {
    const service = await api<{ sent: boolean }>(`/attendance/check-in/sessions/${sessionId}/deck`, { method: "POST", body: signal, quiet: true });
    if (service.ok) return NextResponse.json({ sent: true }, { status: 202 });
    if (service.error.status !== 403 && service.error.status !== 404) {
      return NextResponse.json({ sent: false }, { status: service.error.status || 502 });
    }
  }
  const result = await api<{ sent: boolean }>("/attendance/live/deck", { method: "POST", body: signal, quiet: true });
  return NextResponse.json({ sent: result.ok }, { status: result.ok ? 202 : result.error.status || 502 });
}
