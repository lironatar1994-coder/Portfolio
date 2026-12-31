# LA webs, visual direction (1 January 2027)

Replaces the white cloth and blue thread of December 2026 (in the git history). The owner found it "very blue, very white, a bit boring".

## The idea

A dark stage and one scarlet thread: **חוט השני**, shani, the Hebrew idiom for the line that runs through everything. The page follows it from top to bottom:

1. **The hall.** A curved wall of live websites, all in the visitor's name as they type. Scarlet silk moves behind it. Scrolling swaps the site in the middle and stays on the hero; only a press goes into a site.
2. **The journey.** The scroll pulls one thread through a dark world. It draws a moon, a calendar, a shekel, a star, a sun, a screen and a heartbeat, and at each of them an automation happens. The last two are real systems of the studio, Desk and Server Monitor, with made-up data.
3. **More to want:** an ad, sales, a CRM, anything.
4. **Real work:** the newest sites first, their whole hero, in motion.
5. **The finale.** Everything joins into one thread that writes "בואו נדבר" and ties itself round the button.

## Who it has to convince

An Israeli business owner about to spend thousands of shekels, **usually on a phone**. The owner's words: overwhelm them with how good the design is, and they will trust us. So the page does things instead of claiming them.

- **The phone comes first.** Every scene has its own composition there, not a shrunk desktop.
- **Show, do not explain.** One short question and the thing itself, moving. If a section needs a paragraph, it is the wrong section.
- The hero asks two questions, "מה שם העסק?" and "מה התחום?". The second is a smart search (`trades.js`), a list and tags on the thread in one; when the name already says it, it answers itself.
- On the hero there is one thing to do: answer them. No WhatsApp button and no sound button until it has passed.
- No price on the homepage and no list of questions (removed at the owner's request). The paid landing pages keep theirs.
- Automations, not chatbots.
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

Each of the 12 fields has six designs: its own (`sites/<id>.js`, each as if by a different designer) and five that fit any field in three colourings (`looks.js`). A design is one screen, sized with container units, good from 1440 down to 340, for names of 2 to 28 characters. A container query cannot style the container itself: put grids and padding on an inner element.

## Motion

- Everything is a function of the scroll position, and scrolling back rewinds it. Only the silk, the drifting wall and the breathing of the thread run on their own.
- Transform and opacity only. The wall is live pages, but each is `contain: strict` and moves as one layer. The silk is a mesh with one light, not a full-screen shader, and runs in its own thread (`silk.js` is both the module and the worker). The threads are drawn on one canvas each, only the visible part.
- `prefers-reduced-motion`, missing WebGL and missing JavaScript each get a complete flat page.

## Speed

The first screen never waits for the rest: `home.css` holds only the hero, `rest.css` arrives after it, each design brings its styles when it is first worn, pictures on the wall are 480 and 200 pixels wide, and every lower section loads its code when it is less than two screens away. Compare with the live version before releasing, compressed, on a slowed-down phone. It must not be slower.
