# How the pictures of the trades were made

Each trade has three pictures, made with Codex (`image_generation`) and directed by GPT-6.3-Astra, which looked at every
result and made up to three before choosing. Every chosen picture was then looked at here before it went in.

1. **The art** (portrait, 1024x1536). Its full prompt is in `docs/trade-pictures.json`, one for each trade. Two kinds:
   an empty, even wall where the name is set, or one blank sign that waits for it. Never any text in the picture.
2. **The wide scene** (1536x1024), with the art as the only reference: "the same scene as the attached picture, composed
   again for a wide desktop screen. The subject whole and large in the left 58 percent; the right 40 percent only the same
   calm, plain background, empty for a headline. A separate blank sign is left out; a blank label that belongs to the
   subject stays blank. No people, hands, text, logos or known shapes."
3. **The four things it sells** (1024x1024), with the art as the only reference: "a sheet of exactly four photographs in
   a strict 2 by 2 grid, cut exactly through the middle, no gap or border. Each quarter one simple subject that says it at
   thumbnail size, on a calm background from the palette of the reference." Then the names and notes of the four services.

## To add a trade

Put its words in `trades.json`, its pictures in `all/`, `wide/` and `four/` as `<id>.png`, and run
`python scripts/trade-pics.py <folder>`. It makes every size, measures the wall, the sign and the contrast, and writes
`src/home/trade-data.js`. Then open `/#b=<name>&f=<id>` on a phone and on a desktop and look.
