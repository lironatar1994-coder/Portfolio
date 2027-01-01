# LA webs, visual direction (1 January 2027)

Replaces the white cloth and blue thread of December 2026 (in the git history). The owner found it "very blue, very white, a bit boring".

## The idea

A dark stage and one scarlet thread: **חוט השני**, shani, the Hebrew idiom for the line that runs through everything. The page follows it from top to bottom:

1. **Who, and what for.** The first screen is only the studio: LA webs, giant, written with one rope that hangs from above (LA in bone and webs in scarlet, as in the logo), and "בניית אתרים, אוטומציה עסקית ומערכות לחזון שלכם." An arrow, and nothing to fill in.
   **Let us make it for you.** The scroll pulls the logo down and bends the thread it hangs from into a line to write on. "בואו נעשה לכם את זה.", one question, "מה שם העסק שלכם?", and the line. Every key pulls on it. When the trade is known the rope takes its colour, and when it is chosen the rope leaves the letters and weaves the visitor's real site, band after band, along the site's own lines. Its end becomes the caret once more and is gone. Somebody who only scrolls sees it weave a sample business, and then others.
2. **The journey.** The scroll pulls one thread through a dark world. Each rest is one capability, said very large, with one thing happening at scale: your own bot, messages, emails, reminders, payments, a report every morning, and two real systems of the studio, Desk and Server Monitor, with made-up data. No little stories about moving a diary entry.
3. **More to want:** an ad, sales, a CRM, anything.
4. **Real work:** the newest sites first, their whole hero, in motion.
5. **The finale.** Everything joins into one thread that writes "בואו נדבר" and ties itself round the button.

## Who it has to convince

An Israeli business owner about to spend thousands of shekels, **usually on a phone**. The owner's words: overwhelm them with how good the design is, and they will trust us. So the page does things instead of claiming them.

- **The phone comes first.** Every scene has its own composition there, not a shrunk desktop.
- **Show, do not explain.** One short question and the thing itself, moving. If a section needs a paragraph, it is the wrong section.
- **Never crowded.** The owner's word about the first version of the hero was "crowded, crowded, crowded". One thing at a time: one question, one picture, one way on. About five elements on the phone's first screen. Remove before adding.
- The field is written, not picked from tags. The search (`trades.js`) suggests while typing. When the name already says it, the answer is written and selected, so Enter keeps it and the first key replaces it.
- **A trade has a site of its own.** One picture made for it, without a word in it; the name, line, prices and button are live text over its empty wall or on its blank sign. No two neighbours share a typeface, a colour or a layout. The bar is a site of the year: a picture that is only correct is made again.
- The logo has to become the site. It never fades out while something else appears. The moment takes about two and a half seconds and ends on the real, working site; if the pictures are late the cloth waits for them, 4.5 seconds at most.
- The rope is one clean colour at a time. Two contrasting strands look like hazard tape.
- The first screen says "לחזון שלכם". The same words come back over the finished site, "החזון שלכם כבר כאן.", when it has come true, and not before.
- On a phone the keyboard covers the lower half: question, text and suggestions stay in the top 380 pixels.
- The first screen has no photograph. The logo is the picture, and it is in the page itself, so it is there in the first frame.
- On the hero there is one thing to do: answer the question. No WhatsApp button and no sound button until it has passed.
- No price on the homepage and no list of questions (removed at the owner's request). The paid landing pages keep theirs.
- Automations are the offer, and a bot is one of them, never the whole story.
- No slogans, testimonials, numbers of customers or results. None has been measured.
- Say whose each project is: client, the studio's own, or a demo.

## Colour

| Token | Value | Use |
| --- | --- | --- |
| `--night` | `#0c0607` | The stage |
| `--coal` | `#1b0f11` | Quiet surfaces on the stage |
| `--bone` | `#fff4ef` | Text on dark |
| `--ash` | `#d9c2bd` | Secondary text on dark |
| `--dye` | `#d5191b` | Scarlet: the thread, the silk, actions |
| `--hot` | `#ff4536` | Scarlet on dark, focus, what is chosen |
| `--linen`, `--ink`, `--mid` | light pages | Reading pages (projects, services, legal) |

Every other colour belongs to a client's site, an instant site, or a scene dressed in the visitor's field.

## Type

**Miriam Libre 700** for headings, **Assistant** for reading. The thread writes its own letters (`finale.js`): square, one stroke wide, in the same spirit.

## The maker

Every business gets one site, the best there is for its trade. Six designs to scroll through were confusing and weaker (the owner, 1 January 2027: "I do not understand why I see five designs here, and it looks bad"). The level to reach is the gel nail studio (`nails`): a whole hero designed first as one idea by Codex, then rebuilt live. Its photograph has no text in it, the name is real type as wide as the screen, and the subject, cut out of the same photograph, passes in front of the letters and covers a third of their height (`s-editorial` in `trade-sites.js`, `over` in the trade's data). A design is one screen, sized with container units, good from 1440 down to 340, for names of 2 to 28 characters. A container query cannot style the container itself: put grids and padding on an inner element.

## Motion

- Everything is a function of the scroll position, and scrolling back rewinds it. Only the silk, the drifting wall and the breathing of the thread run on their own.
- Transform and opacity only. The wall is live pages, but each is `contain: strict` and moves as one layer. The silk is a mesh with one light, not a full-screen shader, and runs in its own thread (`silk.js` is both the module and the worker). The threads are drawn on one canvas each, only the visible part.
- `prefers-reduced-motion`, missing WebGL and missing JavaScript each get a complete flat page.

## Speed

The first screen never waits for the rest: `home.css` holds only the hero, `rest.css` arrives after it, each design brings its styles when it is first worn, pictures on the wall are 480 and 200 pixels wide, and every lower section loads its code when it is less than two screens away. Compare with the live version before releasing, compressed, on a slowed-down phone. It must not be slower.
