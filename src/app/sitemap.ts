import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

/** The pages a visitor can reach without an account. */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: { path: string; priority: number }[] = [
    { path: "/", priority: 1 },
    { path: "/register", priority: 0.6 },
    { path: "/signin", priority: 0.5 },
    { path: "/privacy", priority: 0.3 },
    { path: "/terms", priority: 0.3 },
    { path: "/eula", priority: 0.3 },
  ];
  return pages.map(({ path, priority }) => ({ url: `${SITE_URL}${path}`, priority }));
}
