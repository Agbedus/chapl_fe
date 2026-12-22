# Christli — web

The website and web app for Christli, church management for a church
with many branches: the marketing site at `/`, the signed-in product at
`/app`, shared sermons and events at `/s/{id}` and `/e/{id}`, and the
privacy policy, terms and licence agreement.

It is a Next.js 16 app with no database of its own. Every read and write
goes to the Christli API (the `chapl` repository) from the server, with
the session in an httpOnly cookie. `AGENTS.md` explains how the code is
put together and why.

## Run it locally

Node 20.9 or later, and the API running on port 8000.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```

All three must be clean before a push. The build is the real gate.

## Deploying

Vercel, or anything that runs `npm run build` and `npm start` on Node 20.9+.

1. Set the environment (see `.env.example`):
   - `CHAPL_API_URL`: the API's https address, ending `/api/v1`. Required.
   - `SITE_URL`: the site's own https address, once the domain is live.
     Link previews, the sitemap and robots.txt use it.
2. On the API, add this site's origin to `BACKEND_CORS_ORIGINS`, or the
   live channel's handshake is refused.
3. Deploy, then check `/`, `/signin`, `/robots.txt`, `/sitemap.xml` and
   one signed-in page.

What the deployment sends with every page is set in `next.config.ts`:
no framing by other sites, no MIME sniffing, a strict referrer, HSTS,
and the browser features the product does not use switched off.
