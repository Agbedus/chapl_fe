import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

/**
 * The public pages may be indexed; the product, its routes and anything
 * reached from a one-time link may not. Shared sermons and events (`/s`,
 * `/e`) stay open: a preview in a chat is exactly what they are for.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/app", "/api", "/invite", "/stage", "/verify", "/reset-password", "/forgot-password"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
