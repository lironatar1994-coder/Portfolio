// The small service beside the static site: everything under /live/. It faces the internet through Nginx, so every request
// is checked here too: method, origin, type, size and how often. Nothing about a visitor is logged.
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { limiter, loopback, visitor } from './limits.mjs';
import { createRooms, FIELDS, readOrder, same } from './rooms.mjs';
import { createCloth } from './cloth.mjs';
import { readName } from './names.mjs';

const file = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const BODY = 2048, MIN = 60_000, HOUR = 60 * MIN;
const no = (status, error, headers) => Object.assign(new Error(error), { status, headers, known: true });
const busy = () => no(429, 'רגע אחד, ותנסו שוב.', { 'Retry-After': '60' });

export function createLive({ dir, adminKey = '', production = false, revision = () => 'dev', timing = {}, limits = {} }) {
  // In production a short key is a mistake, so the owner's page stays closed rather than easy to guess.
  const owner = adminKey.length >= (production ? 24 : 1) ? adminKey : '';
  const rooms = createRooms({ ...timing, ...limits.rooms }), cloth = createCloth({ dir, ...limits.cloth });
  // [per visitor, everyone together]. A phone network puts many people behind one address, so these are roomy.
  const pair = (mine, total, ms) => ({ mine: limiter(mine, ms), total: limiter(total, ms, 1) });
  const caps = { rooms: pair(40, 1500, HOUR), streams: pair(150, 9000, 10 * MIN), writes: pair(80, 4000, 10 * MIN), names: pair(30, 600, 10 * MIN) };
  const wrong = limiter(10, 15 * MIN), open = new Map();
  const sweeper = setInterval(() => { cloth.tidy(); wrong.sweep(); for (const { mine, total } of Object.values(caps)) { mine.sweep(); total.sweep(); } }, MIN);
  sweeper.unref();
  const page = owner ? { html: file('admin.html'), css: file('admin.css'), js: file('admin.js') } : null;

  // On the developer's own computer everybody is 127.0.0.1, so the per visitor limits would only get in the way.
  const free = who => !production && loopback(who);
  const spend = (name, who) => { if (free(who)) return; const cap = caps[name]; if (!cap.mine.take(who) || !cap.total.take('all')) throw busy(); };

  function send(res, status, body, headers = {}) {
    const text = typeof body === 'string' ? body : JSON.stringify(body);
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'", 'Cross-Origin-Resource-Policy': 'same-origin', ...headers, 'Content-Length': Buffer.byteLength(text),
    });
    res.end(res.req.method === 'HEAD' ? undefined : text);
  }

  /** A write must come from a page of this site. Browsers always say where a POST comes from. */
  function fromHere(req) {
    const origin = req.headers.origin;
    if (origin === 'https://lawebs.co.il') return;
    if (!production && /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(origin || '')) return;
    throw no(403, 'אפשר רק מהאתר.');
  }
  async function readBody(req) {
    if (!/^application\/json(?:\s*;.*)?$/i.test(req.headers['content-type'] || '')) throw no(415, 'JSON בלבד.');
    const tooBig = () => no(413, 'גדול מדי.', { Connection: 'close' });
    if (Number(req.headers['content-length']) > BODY) throw tooBig();
    const parts = []; let size = 0;
    for await (const part of req.iterator({ destroyOnReturn: false })) { size += part.length; if (size > BODY) throw tooBig(); parts.push(part); }
    let body;
    try { body = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { throw no(400, 'לא הבנו את הבקשה.'); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw no(400, 'לא הבנו את הבקשה.');
    return body;
  }
  const roomOf = id => { const room = rooms.get(id); if (!room) throw no(404, 'החיבור הסתיים.'); return room; };

  function onlyOwner(req, who) {
    if (!owner) throw no(404, 'לא נמצא.');
    // After too many wrong tries even the right key waits, so guessing learns nothing.
    if (wrong.full(who)) throw no(429, 'יותר מדי ניסיונות. נסו שוב בעוד רבע שעה.', { 'Retry-After': '900' });
    if (!same(req.headers['x-admin-key'] || '', owner)) { wrong.take(who); throw no(401, 'המפתח לא נכון.'); }
  }

  const paths = [
    [/^\/live\/api\/health$/, { GET(req, res) { send(res, 200, { ok: true, revision: revision(), rooms: rooms.size, streams: rooms.streams }); } }],

    [/^\/live\/api\/rooms$/, { async POST(req, res, who) {
      spend('rooms', who);
      const { f } = await readBody(req);
      if (!FIELDS.includes(f)) throw no(400, 'תחום לא מוכר.');
      const made = rooms.open(f);
      if (!made) throw no(503, 'כל המקומות תפוסים כרגע.', { 'Retry-After': '120' });
      send(res, 201, made);
    } }],
    [/^\/live\/api\/rooms\/([\w-]{8,40})\/events$/, { GET(req, res, who, [id], query) {
      const room = roomOf(id), role = query.get('as');
      if (role !== 'host' && role !== 'guest') throw no(400, 'לא הבנו את הבקשה.');
      if (role === 'host' && !rooms.isHost(room, query.get('key'))) throw no(403, 'המפתח לא נכון.');
      spend('streams', who);
      const mine = open.get(who) || 0;
      if (!rooms.hasSpace(room) || (!free(who) && mine >= 20)) throw busy();
      open.set(who, mine + 1);
      res.on('close', () => { const left = open.get(who) - 1; if (left > 0) open.set(who, left); else open.delete(who); });
      res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
      req.socket.setNoDelay(true);
      const last = Number(req.headers['last-event-id']);
      rooms.listen(room, role, res, Number.isInteger(last) && last > 0 ? last : 0);
    } }],
    [/^\/live\/api\/rooms\/([\w-]{8,40})\/order$/, { async POST(req, res, who, [id]) {
      spend('writes', who);
      const order = readOrder(await readBody(req));
      if (!order) throw no(400, 'ההזמנה לא תקינה.');
      const room = roomOf(id), n = rooms.order(room, order);
      if (!n) throw no(429, 'מספיק הזמנות לפעם אחת.');
      send(res, 202, { n, host: rooms.hasHost(room) });
    } }],
    [/^\/live\/api\/rooms\/([\w-]{8,40})\/confirm$/, { async POST(req, res, who, [id]) {
      spend('writes', who);
      const { n } = await readBody(req), room = roomOf(id);
      if (!rooms.isHost(room, req.headers['x-room-key'])) throw no(403, 'המפתח לא נכון.');
      if (!rooms.confirm(room, n)) throw no(400, 'אין הזמנה כזאת.');
      send(res, 202, { ok: true });
    } }],

    [/^\/live\/api\/cloth$/, {
      GET(req, res) {
        const { body, etag } = cloth.publicPage(), headers = { ETag: etag, 'Cache-Control': 'public, max-age=60' };
        // Nginx turns the tag into W/"..." when it compresses the answer. It is still the same cloth.
        if ((req.headers['if-none-match'] || '').split(',').some(tag => tag.trim().replace(/^W\//, '') === etag)) { res.writeHead(304, headers); res.end(); } else send(res, 200, body, headers);
      },
      async POST(req, res, who) {
        spend('names', who);
        const { name, error } = readName((await readBody(req)).name);
        if (error) throw no(400, error);
        const said = cloth.offer(name, who, !free(who));
        if (said === 'today') throw no(429, 'מספיק שמות להיום. נתראה מחר.', { 'Retry-After': '3600' });
        if (said === 'full') throw no(429, 'הרבה שמות מחכים עכשיו. נסו שוב מחר.', { 'Retry-After': '3600' });
        send(res, 202, { ok: true });
      },
    }],

    [/^\/live\/api\/admin\/names$/, { GET(req, res, who) { onlyOwner(req, who); send(res, 200, cloth.desk()); } }],
    [/^\/live\/api\/admin\/names\/(\d{1,12})$/, { async POST(req, res, who, [id]) {
      onlyOwner(req, who);
      const did = (await readBody(req)).do;
      if (!['weave', 'skip', 'remove'].includes(did)) throw no(400, 'לא הבנו את הבקשה.');
      send(res, cloth.move(Number(id), did) ? 200 : 409, cloth.desk());
    } }],
    [/^\/live\/api\/admin\/undo$/, { async POST(req, res, who) { onlyOwner(req, who); const { id } = await readBody(req); send(res, cloth.undo(id) ? 200 : 409, cloth.desk()); } }],

    [/^\/live\/admin\/?$/, { GET(req, res) {
      if (!page) throw no(404, 'לא נמצא.');
      const nonce = randomBytes(16).toString('base64');
      send(res, 200, page.html.replace('{{nonce}}', nonce), {
        'Content-Type': 'text/html; charset=utf-8', 'X-Frame-Options': 'DENY', 'X-Robots-Tag': 'noindex, nofollow', 'Cross-Origin-Opener-Policy': 'same-origin',
        'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; require-trusted-types-for 'script'; trusted-types 'none'`,
      });
    } }],
    [/^\/live\/admin\.(css|js)$/, { GET(req, res, who, [kind]) {
      if (!page) throw no(404, 'לא נמצא.');
      send(res, 200, page[kind], { 'Content-Type': `text/${kind === 'js' ? 'javascript' : 'css'}; charset=utf-8`, 'Cache-Control': 'no-cache' });
    } }],
  ];

  async function handle(req, res) {
    const [path, search = ''] = req.url.split('?', 2);
    for (const [shape, methods] of paths) {
      const hit = shape.exec(path);
      if (!hit) continue;
      const method = req.method === 'HEAD' && !path.endsWith('/events') ? 'GET' : req.method;
      // Without an owner's key these addresses do not exist, whatever the method.
      if (!owner && path.includes('/admin')) break;
      if (!Object.hasOwn(methods, method)) throw no(405, 'לא נתמך.', { Allow: Object.keys(methods).join(', ') });
      if (method !== 'GET') fromHere(req);
      return methods[method](req, res, visitor(req), hit.slice(1), new URLSearchParams(search));
    }
    throw no(404, 'לא נמצא.');
  }

  const server = createServer({ maxHeaderSize: 8192, headersTimeout: 10_000, requestTimeout: 10_000, keepAliveTimeout: 5000, connectionsCheckingInterval: 5000 }, async (req, res) => {
    res.on('error', () => {});
    try { await handle(req, res); } catch (error) {
      if (res.headersSent || res.destroyed || req.destroyed && !req.complete) { res.destroy(); return; }
      // What broke and where, never what was sent.
      if (!error.known) console.error('live:', error.code || error.name, String(error.stack).split('\n').find(line => /^\s+at /.test(line))?.trim() || '');
      send(res, error.status || 500, { error: error.known ? error.message : 'משהו נתקע אצלנו. נסו שוב.' }, error.headers);
    }
  });
  server.maxConnections = 300;                             // see the caps in rooms.mjs
  return {
    server, owner: !!owner,
    /** Says goodbye to every open room, then closes. */
    close: () => new Promise(done => { clearInterval(sweeper); rooms.close(); server.close(() => { cloth.close(); done(); }); server.closeIdleConnections(); setTimeout(() => server.closeAllConnections(), 500).unref(); }),
  };
}
