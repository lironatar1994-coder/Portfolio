# LA webs

The studio site at https://lawebs.co.il. Hebrew, RTL, static, no framework and no external requests.

The homepage sells by doing. A visitor types a business name, it is woven in blue thread into white cloth, the threads are pulled out, and a finished site for that business is standing behind them. The same site then turns into a phone, and an order sent from it arrives on the owner's screen. Then the page asks what else they want and shows it running for their business: an ad, sales coming in, a CRM, an automation, anything. After that comes the real work, filmed in use. The bot is only a wink at the end of the questions.

This folder (`Work\LAWEBS`) and `Work\Portfolio` are two checkouts of the same GitHub repository. Work here; pull before working in the other one.

## Run

Node 22 or later.

```powershell
npm install
npm run dev          # http://127.0.0.1:4173, rebuilds on save
npm run build
npm run check
npm run live          # the small service (phone to screen, the cloth) on port 3195; set ADMIN_KEY=local-test for /live/admin
npm run test:unit    # the service and the sun
npm run test:browser # needs the dev server running, uses Microsoft Edge
```

## Where things are

| What | Where |
| --- | --- |
| Homepage text and structure | `src/home/page.mjs` |
| What is said about each project | `src/home/work.mjs` (every claim was checked; keep it that way) |
| The instant sites, one file per field | `src/home/sites/`, shared shell in `site-core.js` and `site-core.css` |
| "Want an ad? Want to sell?" scenes | `src/home/offer.mjs` (markup), `offer.js` (behaviour), `ads.js` (words, colours and sample sales per field), `wall.js` (the woven transition) |
| The ad as a real video | `keep.js` (the button), `adfilm.js` (draws, encodes), `vendor/mp4.js`, music in `public/audio/` from `scripts/make-ad-track.py` |
| Phone to screen | `phone.js`, `qr.js` in the browser, `server/rooms.mjs` on the server |
| The shared cloth, `/cloth/` | `cloth.mjs`, `cloth.js`, `cloth.css`; names and approval in `server/` |
| The hour of the sky, Shabbat | `sun.js`; try another moment with `?now=2026-12-25T16:20+02:00` |
| Sound | `sound.js` answers the moments announced through `tell.js` |
| Client films, price and questions | `src/home/show.mjs`, `show.css` |
| The woven cloth | `src/home/loom.js` |
| The scroll choreography and the typed name | `src/home/stage.js` |
| The owner's screen | `src/home/owner.js` |
| Thread, sea and sky | `src/home/sky.js` |
| Inner pages (projects, services, about, legal, 404) | `src/home/inner.mjs`, `inner.css` |
| Films of the real products | `public/media/<slug>-wide.mp4`, `<slug>-tall.mp4` with a `.webp` poster each |
| Paid landing pages `/lp/` and `/lp/short/` | `scripts/landing.mjs`, `src/styles.css`, `src/app.js`. The old design, on purpose: campaigns point at them |
| Titles, structured data, sitemap | `scripts/seo.mjs`, service copy in `src/seo-content.mjs` |

## Common changes

- **A link for a prospect:** `https://lawebs.co.il/#b=<business name>&f=<field>` opens with their name already woven. Fields: `food beauty build shop law clinic service events`. The name is after the `#`, so it never reaches the server.
- **A new project:** add it to `clients` or `products` in `work.mjs`, and put its films in `public/media/`. The build finds them by name.
- **A new field:** copy `sites/food.js`, add it to `sites/index.js` and to `ads.js`.
- **The starting price:** `priceFrom` in `src/projects.mjs`.
- **The share image:** `node scripts/render-share.mjs` with the dev server running.

## Deploy

```powershell
.\deploy.ps1 -CommitMessage "What changed"
```

It builds, checks, commits, pushes to GitHub, and then the server builds that exact revision, swaps it in and keeps the previous version as a backup.

The same deploy updates the small service in `server/` (`scripts/deploy-live.sh`): `lawebs-live.service` on 127.0.0.1:3195, behind `/live/`. It restarts only when `server/` changed, and a failure there never takes the site down. Its data (`/var/lib/lawebs-live`) and settings (`/opt/lawebs-live/shared/lawebs-live.env`) stay on the server.

**Approving names for the cloth:** https://lawebs.co.il/live/admin with the key after `#k=`, or typed on the page. The key is in the settings file on the server. A skipped or removed name is deleted after an hour.

Photos of the instant sites were generated; prompts are in `docs/generated-images-v2.md`. Font licences sit beside the fonts.
