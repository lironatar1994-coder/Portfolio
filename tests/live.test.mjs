// node --test tests/live.test.mjs   (real HTTP on a free port, its own temporary database)
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Playwright also collects *.test.mjs from this folder. There is nothing here for it.
const mine = process.env.NODE_TEST_CONTEXT || process.argv.some(a => a.endsWith('live.test.mjs')) && !process.argv.some(a => a.includes('playwright'));
if (mine) {
  const { createLive } = await import('../server/app.mjs');
  const { readName } = await import('../server/names.mjs');
  const site = 'https://lawebs.co.il', key = 'k'.repeat(32), cleanup = [];
  after(async () => { for (const undo of cleanup.reverse()) await undo(); });

  async function start(options = {}) {
    const dir = options.dir || mkdtempSync(join(tmpdir(), 'lawebs-live-'));
    const live = createLive({ dir, adminKey: key, production: true, ...options });
    await new Promise(done => live.server.listen(0, '127.0.0.1', done));
    let open = true;
    const stop = async () => { if (open) { open = false; await live.close(); } };
    cleanup.push(() => { try { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } catch { /* Windows may still hold it */ } }, stop);
    const base = `http://127.0.0.1:${live.server.address().port}/live`;
    const get = (path, headers = {}) => fetch(base + path, { headers });
    const post = (path, body, headers = {}) => fetch(base + path, { method: 'POST', headers: { origin: site, 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
    return { base, dir, get, post, stop };
  }

  /** A small EventSource: collects events, and next(name) waits for the first one of that name not taken yet. */
  async function listen(url, headers = {}) {
    const stop = new AbortController(), res = await fetch(url, { headers, signal: stop.signal }), events = [], waiting = new Set();
    let ended = false;
    if (res.ok) (async () => {
      let text = '';
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          text += value;
          for (let cut; (cut = text.indexOf('\n\n')) >= 0; text = text.slice(cut + 2)) {
            const at = Object.fromEntries(text.slice(0, cut).split('\n').filter(l => /^\w+: /.test(l)).map(l => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 2)]));
            if (at.event) events.push({ name: at.event, id: at.id, data: JSON.parse(at.data) });
          }
          for (const look of waiting) look();
        }
      } catch { /* closed by the test */ }
      ended = true; for (const look of waiting) look();
    })();
    return {
      status: res.status, type: res.headers.get('content-type'), events, close: () => stop.abort(), get ended() { return ended; },
      next: name => new Promise((done, fail) => {
        const timer = setTimeout(() => { waiting.delete(look); fail(new Error(`no "${name}" event; got ${JSON.stringify(events)}`)); }, 3000);
        const look = () => { const i = events.findIndex(e => e.name === name); if (i < 0) return; clearTimeout(timer); waiting.delete(look); done(events.splice(i, 1)[0].data); };
        waiting.add(look); look();
      }),
    };
  }
  const until = async check => { for (let i = 0; i < 100; i++) { if (await check()) return; await new Promise(r => setTimeout(r, 30)); } assert.fail('waited too long'); };

  test('an order goes from the phone to the screen, and its confirmation back', async () => {
    const { base, get, post, stop } = await start();
    const made = await post('/api/rooms', { f: 'food' }), room = await made.json();
    assert.equal(made.status, 201);
    assert.match(room.id, /^[\w-]{12,}$/); assert.ok(room.key.length >= 20); assert.equal(room.ttl, 1800);

    const events = `${base}/api/rooms/${room.id}/events`, host = await listen(`${events}?as=host&key=${room.key}`);
    assert.match(host.type, /^text\/event-stream/);
    assert.deepEqual(await host.next('hello'), { field: 'food', guests: 0 });
    const phone = await listen(`${events}?as=guest`);
    assert.deepEqual(await phone.next('hello'), { field: 'food', guests: 1 });
    assert.deepEqual(await host.next('joined'), { guests: 1 });
    assert.deepEqual(await get('/api/health').then(r => r.json()), { ok: true, revision: 'dev', rooms: 1, streams: 2 });

    const sent = await post(`/api/rooms/${room.id}/order`, { items: [[0, 1], [3, 2]], when: 1, name: '<b>free text</b>' });
    assert.equal(sent.status, 202); assert.deepEqual(await sent.json(), { n: 1, host: true });
    assert.deepEqual(await host.next('order'), { n: 1, items: [[0, 1], [3, 2]], when: 1 }, 'only the numbers arrive');

    // The key opens the room for the screen only.
    assert.equal((await post(`/api/rooms/${room.id}/confirm`, { n: 1 })).status, 403);
    assert.equal((await post(`/api/rooms/${room.id}/confirm`, { n: 1 }, { 'x-room-key': 'wrong' })).status, 403);
    assert.equal((await listen(`${events}?as=host&key=wrong`)).status, 403);
    assert.equal((await post(`/api/rooms/${room.id}/confirm`, { n: 2 }, { 'x-room-key': room.key })).status, 400);
    assert.equal((await post(`/api/rooms/${room.id}/confirm`, { n: 1 }, { 'x-room-key': room.key })).status, 202);
    assert.deepEqual(await phone.next('confirm'), { n: 1 });

    // A screen that comes back with nothing remembered gets the order and its confirmation. One that saw the order gets
    // only what came after it.
    host.close();
    const again = await listen(`${events}?as=host&key=${room.key}`);
    assert.deepEqual(await again.next('hello'), { field: 'food', guests: 1 });
    assert.equal((await again.next('order')).n, 1); assert.deepEqual(await again.next('confirm'), { n: 1 });
    const resumed = await listen(`${events}?as=guest`, { 'last-event-id': '1' });
    assert.deepEqual(await resumed.next('confirm'), { n: 1 });
    assert.equal(resumed.events.some(e => e.name === 'order'), false);

    phone.close(); resumed.close();
    assert.equal(typeof (await again.next('left')).guests, 'number');
    await until(async () => (await get('/api/health').then(r => r.json())).streams === 1);

    for (let n = 2; n <= 5; n++) assert.equal((await post(`/api/rooms/${room.id}/order`, { items: [[1, 1]], when: 0 })).status, 202);
    assert.equal((await post(`/api/rooms/${room.id}/order`, { items: [[1, 1]], when: 0 })).status, 429, 'five orders a room');
    await stop();
    assert.deepEqual(await again.next('bye'), {});
  });

  test('a room ends by itself: its time is up, or the screen is gone', async () => {
    const { base, get, post } = await start({ timing: { ttl: 900, grace: 250, sweep: 40, beat: 60 } });
    const left = await post('/api/rooms', { f: 'law' }).then(r => r.json()), kept = await post('/api/rooms', { f: 'shop' }).then(r => r.json());
    const host = await listen(`${base}/api/rooms/${kept.id}/events?as=host&key=${kept.key}`), phone = await listen(`${base}/api/rooms/${left.id}/events?as=guest`);
    assert.deepEqual(await phone.next('bye'), {});
    assert.equal((await get('/api/health').then(r => r.json())).rooms, 1, 'the room with its screen is still open');
    assert.deepEqual(await host.next('bye'), {});
    await until(() => host.ended);
    assert.equal((await get(`/api/rooms/${kept.id}/events?as=guest`)).status, 404);
  });

  test('bad requests are refused', async () => {
    const { base, get, post } = await start({ limits: { rooms: { maxRooms: 6 } } });
    const room = await post('/api/rooms', { f: 'shop' }).then(r => r.json()), order = `/api/rooms/${room.id}/order`;
    const bad = [{}, { items: [], when: 0 }, { items: [[0, 0]], when: 0 }, { items: [[8, 1]], when: 0 }, { items: [[0, 10]], when: 0 }, { items: [[0, 1.5]], when: 0 }, { items: [['0', 1]], when: 0 }, { items: [[0, 1, 2]], when: 0 },
      { items: [[0, 1]], when: 10 }, { items: [[0, 1]], when: 'היום' }, { items: [[0, 1]] }, { items: Array(9).fill([0, 1]), when: 0 }, { items: [[0, 1], [0, 1]], when: 0 }, [], 'null', '{"items":'];
    for (const body of bad) assert.equal((await post(order, body)).status, 400, JSON.stringify(body));
    assert.equal((await post('/api/rooms', { f: 'constructor' })).status, 400);
    assert.equal((await post('/api/rooms', { f: 'food', pad: 'x'.repeat(2100) })).status, 413);
    assert.equal((await post('/api/rooms', { f: 'food' }, { 'content-type': 'text/plain' })).status, 415);
    for (const origin of ['https://evil.example', 'http://127.0.0.1:4173', 'https://lawebs.co.il.evil.example', 'null']) assert.equal((await post('/api/rooms', { f: 'food' }, { origin })).status, 403, origin);
    assert.equal((await fetch(`${base}/api/rooms`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"f":"food"}' })).status, 403, 'no origin at all');
    const wrongWay = await get('/api/rooms'); assert.equal(wrongWay.status, 405); assert.equal(wrongWay.headers.get('allow'), 'POST');
    assert.equal((await post('/api/rooms/abcdefghijkl/order', { items: [[0, 1]], when: 0 })).status, 404);
    assert.equal((await get('/api/../../etc/passwd')).status, 404);
    // Everybody together: the seventh room has no place, and says so.
    for (let i = 0; i < 5; i++) assert.equal((await post('/api/rooms', { f: 'food' })).status, 201);
    assert.equal((await post('/api/rooms', { f: 'food' })).status, 503);
  });

  test('one visitor cannot take everything, and the next one still can', async () => {
    const { post } = await start(), from = ip => ({ 'x-real-ip': ip }), open = ip => post('/api/rooms', { f: 'food' }, from(ip)).then(r => r.status);
    const first = await Promise.all(Array.from({ length: 45 }, () => open('203.0.113.7')));
    assert.equal(first.filter(s => s === 201).length, 40); assert.equal(first.filter(s => s === 429).length, 5);
    assert.equal(await open('203.0.113.8'), 201);
    // A home with IPv6 has endless addresses, all in one /64.
    const six = await Promise.all(Array.from({ length: 45 }, (_, i) => open(`2001:db8:1:2::${i + 1}`)));
    assert.equal(six.filter(s => s === 201).length, 40);
    assert.equal(await open('2001:db8:1:3::1'), 201);
  });

  test('names are checked before they join the queue', () => {
    for (const [typed, name] of [['דפוס ראובן', 'דפוס ראובן'], ['  קפה \n נמרוד ', 'קפה נמרוד'], ['צ’יפס “טוב”', 'צ\'יפס "טוב"'], ['בר־לב', 'בר-לב'], ['ד״ר כהן & Co.', 'ד״ר כהן & Co.'], ['כוס קפה', 'כוס קפה'], ['Matsushita', 'Matsushita'], ['אוכל מזין', 'אוכל מזין'], ['יועצת בתזונה', 'יועצת בתזונה'], ['קפה 1948', 'קפה 1948']]) assert.deepEqual(readName(typed), { name });
    for (const typed of ['א', '', '1948', 'א'.repeat(29), 'קפה 😀', '<b>קפה</b>', 'www.kafe.co.il', 'kafe.com', 'קפה 050-1234567', 'שרמוטה', 'f.u.c.k', 'בן זונה', 'sh1t', null, 7, {}]) assert.match(readName(typed).error || '', /[א-ת]/, String(typed));
    assert.equal(readName('א'.repeat(28)).name.length, 28);
  });

  test('the cloth shows a name only after the owner weaves it', async () => {
    let live = await start();
    const names = async () => (await live.get('/api/cloth').then(r => r.json())).names.map(it => it.n), admin = { 'x-admin-key': key };
    const first = await live.get('/api/cloth'), seeded = await first.json(), tag = first.headers.get('etag');
    assert.equal(seeded.count, 10); assert.ok(seeded.names.some(it => it.n === 'דפוס ראובן')); assert.match(first.headers.get('cache-control'), /max-age=60/);
    assert.equal((await live.get('/api/cloth', { 'if-none-match': `W/${tag}` })).status, 304);

    const refused = await live.post('/api/cloth', { name: 'www.site.com' });
    assert.equal(refused.status, 400); assert.match((await refused.json()).error, /[א-ת]/);
    const offer = (name, ip = '203.0.113.20') => live.post('/api/cloth', { name }, { 'x-real-ip': ip });
    for (const name of ['מאפיית אורי', 'מאפיית  אורי!', 'סדר', 'מספרת דנה']) { const said = await offer(name); assert.equal(said.status, 202); assert.deepEqual(await said.json(), { ok: true }); }
    assert.equal((await names()).includes('מאפיית אורי'), false);

    // The owner, and nobody else.
    assert.equal((await live.get('/api/admin/names')).status, 401);
    const desk = await live.get('/api/admin/names', admin).then(r => r.json());
    assert.deepEqual(desk.waiting.map(it => it.n), ['מאפיית אורי', 'מספרת דנה'], 'a known name waits once');
    const act = (it, what) => live.post(`/api/admin/names/${it.id}`, { do: what }, admin);
    assert.equal((await act(desk.waiting[0], 'weave')).status, 200);
    assert.equal((await act(desk.waiting[0], 'weave')).status, 409);
    assert.equal((await act(desk.waiting[1], 'skip')).status, 200);
    assert.equal((await names()).at(-1), 'מאפיית אורי');
    assert.notEqual((await live.get('/api/cloth')).headers.get('etag'), tag);
    let now = await live.post('/api/admin/undo', { id: desk.waiting[1].id }, admin).then(r => r.json());
    assert.deepEqual(now.waiting.map(it => it.n), ['מספרת דנה']); assert.equal(now.undo, null);
    now = await act(now.approved.find(it => it.n === 'SHAY'), 'remove').then(r => r.json());
    assert.deepEqual([now.undo.n, now.undo.did], ['SHAY', 'remove']);
    assert.equal((await live.post('/api/admin/undo', { id: desk.waiting[1].id }, admin)).status, 409, 'a stale page cannot undo a newer move');

    // A restart keeps everything and does not seed again.
    await live.stop(); live = await start({ dir: live.dir });
    assert.equal((await names()).includes('SHAY'), false); assert.equal((await names()).includes('מאפיית אורי'), true);
    for (const n of ['א1', 'א2', 'א3', 'א4', 'א5']) assert.equal((await offer(n)).status, 202);
    assert.equal((await offer('א6')).status, 429, 'five a day'); assert.equal((await offer('א6', '203.0.113.21')).status, 202);
    // One IPv6 line is one visitor, whichever of its networks it writes from.
    const six = []; for (let k = 0; k < 6; k++) six.push((await offer(`ב${k}`, `2001:db8:7:${k + 1}::1`)).status);
    assert.deepEqual(six, [202, 202, 202, 202, 202, 429]);
    for (const part of ['cloth.db', 'cloth.db-wal']) assert.equal(readFileSync(join(live.dir, part)).includes('203.0.113'), false, 'no address in the database');
  });

  test('a refused or removed name is really deleted once it cannot be undone', async () => {
    const live = await start({ limits: { cloth: { undoFor: 150 } } }), admin = { 'x-admin-key': key };
    const onDisk = text => ['cloth.db', 'cloth.db-wal'].some(part => readFileSync(join(live.dir, part)).includes(Buffer.from(text)));
    await live.post('/api/cloth', { name: 'גלידת הדקל' }); await live.post('/api/cloth', { name: 'חומוס אסף' });
    const act = (it, what) => live.post(`/api/admin/names/${it.id}`, { do: what }, admin).then(r => r.json());
    let desk = await live.get('/api/admin/names', admin).then(r => r.json());
    desk = await act(desk.waiting[0], 'weave'); await act(desk.approved.find(it => it.n === 'גלידת הדקל'), 'remove');
    assert.equal(onDisk('גלידת הדקל'), true, 'still there while it can be undone');
    await new Promise(done => setTimeout(done, 200));
    await act(desk.waiting[0], 'weave');                         // any later move, or the minute's sweep, clears it
    assert.equal(onDisk('גלידת הדקל'), false); assert.equal(onDisk('חומוס אסף'), true);
    assert.equal((await live.post('/api/cloth', { name: 'גלידת הדקל' })).status, 202);
    assert.deepEqual((await live.get('/api/admin/names', admin).then(r => r.json())).waiting.map(it => it.n), ['גלידת הדקל'], 'and it may ask again');
  });

  test('the queue has an end', async () => {
    const { post } = await start({ limits: { cloth: { maxWaiting: 2 } } }), said = [];
    for (const name of ['אחת', 'שתיים', 'שלוש']) said.push((await post('/api/cloth', { name })).status);
    assert.deepEqual(said, [202, 202, 429]);
  });

  test("the owner's page: closed without a key, strict with one, tired of guessing", async () => {
    for (const adminKey of ['', 'short']) {
      const { get, post } = await start({ adminKey });
      for (const path of ['/admin', '/admin.js', '/admin.css', '/api/admin/names']) assert.equal((await get(path, { 'x-admin-key': adminKey })).status, 404, path);
      assert.equal((await post('/api/admin/undo', {})).status, 404);
    }
    const { get, post } = await start(), page = await get('/admin'), policy = page.headers.get('content-security-policy');
    assert.equal(page.status, 200); assert.match(policy, /default-src 'none'/); assert.doesNotMatch(policy, /unsafe/); assert.equal(page.headers.get('x-content-type-options'), 'nosniff');
    assert.ok((await page.text()).includes(`nonce="${/nonce-([^']+)/.exec(policy)[1]}"`));
    assert.equal((await post('/api/admin/undo', {}, { 'x-admin-key': key, origin: 'https://evil.example' })).status, 403);
    const guess = (k, ip = '203.0.113.30') => get('/api/admin/names', { 'x-admin-key': k, 'x-real-ip': ip }).then(r => r.status);
    for (let i = 0; i < 10; i++) assert.equal(await guess(`guess ${i}`), 401);
    assert.equal(await guess(key), 429, 'even the right key waits now');
    assert.equal(await guess(key, '203.0.113.31'), 200);
  });
}
