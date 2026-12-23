# LA webs, visual direction (22 December 2026)

Replaces every earlier direction (warm paper, studio blue, the `/next/` preview). Those notes are in the git history.

## The idea

White cloth and one blue thread: tekhelet, the oldest Israeli colour. The Talmud describes it in one line, "התכלת דומה לים, וים דומה לרקיע" (the thread resembles the sea, and the sea resembles the sky), and the page follows that line from top to bottom:

1. **Thread: הצורך שלכם.** The visitor's business name is woven into white linen. The threads come out and their site is there.
2. **Sea: החזון שלכם.** The threads multiply and swell into waves.
3. **Sky: היכולת שלנו.** The camera lifts, and the business "עולה לאוויר".

It also fits the name: a web is a woven thing.

## Who it has to convince

An Israeli business owner about to spend thousands of shekels, often on a phone. They should think: this is my business, this person can build it, and look at everything else they have built. So the page does things instead of claiming them.

- **Show, do not explain.** People do not read. Each screen is one short question and the thing itself, moving. If a section needs a paragraph, it is the wrong section (the owner, 23 December 2026).
- The order builds desire: their site, an ad for them, money coming in, control, free time, anything. Do not open with a bot: everyone has one. It appears as a wink after the visitor has used the chat.
- Keep the page short. Do not add sections; replace one.
- Do not add slogans, testimonials, numbers of customers or results. None has been measured.
- Say whose each project is: client, the studio's own, or a demo.
- Everything interactive is honest: the owner's screen is a demonstration in the browser and says so by being theirs to operate.

## What people take with them

- The ad leaves the site as a real video, signed "נעשה ב־lawebs.co.il". It has to be good enough to post.
- Phone to screen is real, not a simulation. If the service is down the card does not appear and the demo still works.
- The last sky is the real one over Israel now, and wishes "שבת שלום" on Shabbat. Text over it is dark or white by measurement (`tone`), never a guess.
- Sound is silent until asked for, and always one touch from silent again. Never start it by itself: this is a business site.
- A name reaches the shared cloth only after the owner approves it.

## Colour

| Token | Value | Use |
| --- | --- | --- |
| `--white` | `#ffffff` | Page |
| `--linen` | `#f3f7fc` | Quiet surfaces |
| `--ink` | `#0b1d3a` | Text |
| `--mid` | `#465a7c` | Secondary text (7:1 on white) |
| `--dye` | `#1646a8` | Tekhelet: the thread, actions, the demo stage |
| deep | `#061733` | The studio's own products |

One blue for the studio. Every other colour belongs to a client's site, an instant site, or a scene dressed in the visitor's field. No gradients as decoration, no second accent.

## Type

**Miriam Libre 700** for headings and the woven name: square, geometric, from the world of Tel Aviv's modernist White City, and its straight strokes sit well on a woven grid. **Assistant** for reading. Smallest text is 14px, and only inside the owner's screen.

## Motion

- The cloth, the site and the phone are a function of scroll position. Nothing runs on a timer except up to five sample names before anyone types.
- Submitting a name scrolls the page by hand; a wheel, touch, key or scrollbar drag gives control straight back.
- Films weave themselves in (odd rows from the right, even rows from the left), play only while visible, and each has a pause button.
- `prefers-reduced-motion`, missing WebGL and missing JavaScript each get a complete flat page (`.still`, `.no-loom` / `.no-sky`, `plain.css`).
- Never call `scrollIntoView` on this page: it moves the whole page and opens the threads. Use `centre()` from `stage.js`.

## Instant sites

Each file in `src/home/sites/` should look like a different designer made it. One screen, sized with container units, and good at every width from 1440 down to 340, because the page shrinks the same live element from desktop to phone in front of the visitor. Names from 2 to 28 characters must fit.
