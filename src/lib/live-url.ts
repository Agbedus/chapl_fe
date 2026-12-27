import "server-only";

import { API_URL } from "@/lib/api";

/**
 * Where the browser opens its live connection, worked out from the API's
 * own address: the browser cannot see CHAPL_API_URL, and an https page may
 * not open ws:// at all. `stage` is a guest's preacher's screen.
 *
 * A phone cannot reach the development computer through localhost, so a
 * local API is relayed through this app and only one port needs forwarding.
 */
export function liveUrl(channel: "ws" | "stage" = "ws"): string {
  const named = process.env.NEXT_PUBLIC_WS_URL;
  if (named) return channel === "ws" ? named : named.replace(/\/ws\/?$/, "/stage");
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(new URL(API_URL).hostname);
  if (process.env.NODE_ENV === "development" && local) return channel === "ws" ? "/api/realtime" : "/api/realtime?stage=1";
  return `${API_URL.replace(/^http/, "ws")}/realtime/${channel}`;
}
