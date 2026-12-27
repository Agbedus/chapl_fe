import type { NextConfig } from "next";

/**
 * Sent with every response. What is here is what can be said without
 * breaking a page: no other site may frame Christli (a framed sign-in is
 * how clickjacking starts), forms post only here, nothing is sniffed
 * into a script, and the phone features the product never uses are off.
 *
 * There is no script policy yet, deliberately. three.js, MapLibre's
 * worker, YouTube, the map tiles and the API's socket each need naming,
 * and a policy that guesses wrong fails in production only. Write one
 * with `Content-Security-Policy-Report-Only` first and watch it.
 *
 * Wake lock and full screen stay allowed: the presenter uses both.
 */
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=(), usb=()" },
  // Browsers ignore this over plain http, so it is harmless locally.
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const nextConfig: NextConfig = {
  // Pin the workspace root so Turbopack doesn't walk up past this project
  // looking for a lockfile.
  turbopack: { root: __dirname },
  // No `X-Powered-By: Next.js`: it tells a scanner which advisories to try.
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  experimental: {
    // A development tunnel (VS Code's, say) forwards a different Origin
    // from the Host, which Server Actions refuse. Name its host in
    // DEV_ORIGINS (comma-separated) in .env.local; nothing in production.
    serverActions: {
      allowedOrigins:
        process.env.NODE_ENV === "development"
          ? ["localhost:3000", ...(process.env.DEV_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean)]
          : [],
    },
    // A page visited in the last half minute opens from the browser's own
    // copy, then catches up: back and forward between two screens is
    // instant. Any Server Action that writes clears it.
    staleTimes: { dynamic: 30, static: 300 },
  },
};

export default nextConfig;
