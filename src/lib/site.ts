/**
 * The site's own name and address, for anything that has to print a
 * whole URL: link previews, the sitemap, robots.txt.
 *
 * `SITE_URL` is the public address once the domain is bought. Until then
 * Vercel names its production host itself, and locally it is port 3000.
 */
export const SITE_NAME = "Christli";

export const SITE_DESCRIPTION =
  "Christli holds a multi-site church in one place: branches and cell groups, Sunday check-in and the slides on the screen, sermons, giving and follow-ups — plus a door in for every member.";

export const SITE_URL = (
  process.env.SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/+$/, "");
