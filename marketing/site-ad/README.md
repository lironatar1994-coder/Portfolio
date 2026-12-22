# The site ad (vertical, 1080x1920, 33.7 s, 23 December 2026)

Filmed from the real homepage, frame by frame on a frozen clock, so the ad always shows what the site does.

1. Serve the built site on http://127.0.0.1:4173.
2. `node shoot.cjs a`, `b`, `c`, `d` (can run in parallel): the four parts, as frames in `fr/`.
3. `python cuts.py` prints the frames where things happen. `python assemble.py` writes the edit (`list.txt`) and `timeline.json`.
4. `python music.py timeline.json music.wav`: original soundtrack at 120 BPM. The beat lands when the site appears.
5. Encode with ffmpeg: `scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv`, libx264 crf 19, loudness -14 LUFS.

The instruments come from `maavar/ad-alenu/soundtrack.py`. The business in the ad is made up. `out/` is not in Git; the finished film is in the video library, project `lawebs-ad`.
