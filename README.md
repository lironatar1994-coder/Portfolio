# LA webs

The studio site at https://lawebs.co.il. Hebrew, RTL, static, no framework and no external requests.

The homepage sells by doing. The hero has two screens. First the giant logo, written with one rope, and what the studio does. Then the scroll bends the thread it hangs from into a line to write on, under one question. A visitor writes the business name and the field, and the rope leaves the letters and weaves their site. Scrolling shows more designs of it; pressing goes into it, where it can be redesigned, turned into a phone, and ordered from, and the order arrives on the owner's screen. Then one scarlet thread leads through automations, more things to want, real work, and writes "בואו נדבר" round the button.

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
| Five more designs that fit every field | `src/home/looks.js` |
| The two questions, what is written in them, and the letters that travel | `src/home/blank.js`; type and colours of a field before its site is there in `plates.js` |
| The giant logo: its shape, and the still picture in the page | `src/home/logo.js` |
| The rope on the same points, its colours, and the weaving of the site | `src/home/rope.js` (WebGL; without it the still logo stays and the site rises with the thread on its edge) |
| The wall of sites and the silk, on large screens after the answers | `src/home/hall.js`, `src/home/silk.js` |
| The trades the search knows, and their fields | `src/home/trades.js` |
| Trades with a site of their own: words, prices, colours, the page itself | `src/home/trade-data.js`, `src/home/trade-sites.js`, made by `scripts/trade-pics.py` ([how](scripts/trade-pictures.md)), listed in `docs/trades.md` |
| The red thread and its automations | `thread.mjs` (markup), `thread.js` (the thread), `automations.js` (the words) |
| The ending: the thread that writes | `src/home/finale.js`, `finale.css` |
| "Want an ad? Want to sell?" scenes | `src/home/offer.mjs` (markup), `offer.js` (behaviour), `ads.js` (words, colours and sample sales per field), `wall.js` (the woven transition) |
| The ad as a real video | `keep.js` (the button), `adfilm.js` (draws, encodes), `vendor/mp4.js`, music in `public/audio/` from `scripts/make-ad-track.py` |
| Phone to screen | `phone.js`, `qr.js` in the browser, `server/rooms.mjs` on the server |
| The shared cloth, `/cloth/` | `cloth.mjs`, `cloth.js`, `cloth.css`; names and approval in `server/` |
| Shabbat wish | `sun.js`; try another moment with `?now=2026-12-25T18:30+02:00` |
| Sound | `sound.js` answers the moments announced through `tell.js` |
| Films of the work | `src/home/show.mjs`, `show.css` |
| The woven cloth, for `/cloth/` | `src/home/loom.js` |
| The steps, the scroll choreography, the design switcher | `src/home/stage.js` |
| The owner's screen | `src/home/owner.js` |
| Inner pages (projects, services, about, legal, 404) | `src/home/inner.mjs`, `inner.css` |
| Films of the real products, recorded with `scripts/record-sites.mjs` | `public/media/<slug>-wide.mp4`, `<slug>-tall.mp4` with a `.webp` poster each |
| Paid landing pages `/lp/` and `/lp/short/` | `scripts/landing.mjs`, `src/styles.css`, `src/app.js`. The old design, on purpose: campaigns point at them |
| Titles, structured data, sitemap | `scripts/seo.mjs`, service copy in `src/seo-content.mjs` |

## Common changes

- **A link for a prospect:** `https://lawebs.co.il/#b=<business name>&f=<field>` opens with their name already woven. Fields: `food beauty build shop auto fit stay estate law clinic service events`. Add `&d=2-1` for design 2 in colouring 1. The name is after the `#`, so it never reaches the server.
- **A new project:** add it to `clients` or `products` in `work.mjs`, and put its films in `public/media/`. The build finds them by name.
- **A new field:** copy `sites/food.js`, add it to `sites/index.js`, `ads.js`, `plates.js`, `trades.js`, the guess order in `stage.js` and `FIELDS` in `server/rooms.mjs`. Its photos: `<id>-hero.png` and a 2x2 `<id>-items.png`, then `python scripts/gen-photos.py <folder>`.
- **The starting price** (paid landing pages only): `priceFrom` in `src/projects.mjs`.
- **The share image:** `node scripts/render-share.mjs` with the dev server running.

## Deploy

```powershell
.\deploy.ps1 -CommitMessage "What changed"
```

It builds, checks, commits, pushes to GitHub, and then the server builds that exact revision, swaps it in and keeps the previous version as a backup.

The same deploy updates the small service in `server/` (`scripts/deploy-live.sh`): `lawebs-live.service` on 127.0.0.1:3195, behind `/live/`. It restarts only when `server/` changed, and a failure there never takes the site down. Its data (`/var/lib/lawebs-live`) and settings (`/opt/lawebs-live/shared/lawebs-live.env`) stay on the server.

**Approving names for the cloth:** https://lawebs.co.il/live/admin with the key after `#k=`, or typed on the page. The key is in the settings file on the server. A skipped or removed name is deleted after an hour.

Photos of the instant sites were generated; prompts are in `docs/generated-images-v2.md`. Font licences sit beside the fonts.
