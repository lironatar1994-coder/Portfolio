import { test, expect } from '@playwright/test';

// The ad they keep: a real MP4 made in the browser. The page's own build of the module is loaded and asked for one film.
const load = page => page.evaluate(() => { const home = document.querySelector('link[href*="/h/"],script[src*="/h/"]'); return (home.href || home.src).replace(/[^/]+$/, 'adfilm.js'); });

test('the ad becomes a vertical film with sound that a browser can play', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'one film is enough');
  test.setTimeout(120_000);
  await page.goto('/');
  const film = await page.evaluate(async url => {
    const { canFilm, filmAd } = await import(url), progress = [];
    const file = await filmAd({ name: 'קפה תמר', field: 'food', onProgress: part => progress.push(part) });
    const video = Object.assign(document.createElement('video'), { muted: true, src: URL.createObjectURL(file) });
    await new Promise((done, fail) => { video.onloadeddata = done; video.onerror = () => fail(new Error(video.error.message)); });
    const bytes = new TextDecoder('latin1').decode(await file.arrayBuffer());
    return { can: canFilm(), name: file.name, type: file.type, seconds: video.duration, shape: video.videoHeight / video.videoWidth, width: video.videoWidth, sound: bytes.includes('mp4a'), first: bytes.indexOf('moov') < bytes.indexOf('mdat'), rising: progress.every((p, n) => !n || p >= progress[n - 1]), last: progress.at(-1) };
  }, await load(page));
  expect(film).toMatchObject({ can: true, name: 'קפה-תמר-lawebs.mp4', type: 'video/mp4', sound: true, first: true, rising: true, last: 1 });
  expect(film.seconds).toBeCloseTo(10.6, 1);
  expect(film.shape).toBeCloseTo(16 / 9, 2);
  expect(film.width).toBeGreaterThanOrEqual(720);
});

test('a film can be stopped, and is shared or saved', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'one phone is enough');
  await page.goto('/');
  const url = await load(page);
  expect(await page.evaluate(async url => {
    const { filmAd } = await import(url), stop = new AbortController();
    return filmAd({ name: 'בר', field: 'law', signal: stop.signal, onProgress: part => { if (part > .08) stop.abort(); } }).then(() => 'finished', problem => problem.name);
  }, url)).toBe('AbortError');
  const share = how => page.evaluate(async ([url, how]) => {
    const { shareFilm } = await import(url);
    navigator.canShare = () => how !== 'none'; navigator.share = async () => { if (how === 'closed') throw new DOMException('', 'AbortError'); };
    return shareFilm(new File(['x'], 'בר-lawebs.mp4', { type: 'video/mp4' }));
  }, [url, how]);
  expect(await share('sheet')).toBe('shared');
  expect(await share('closed')).toBe('closed');
  const [file, saved] = await Promise.all([page.waitForEvent('download'), share('none')]);
  expect(saved).toBe('saved');
  expect(file.suggestedFilename()).toBe('בר-lawebs.mp4');
});
