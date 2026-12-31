// Phone to screen. A big screen opens a room, phones join it, and an order tapped on a phone reaches the screen.
// Everything is in memory and only small whole numbers pass through: no names, no text, nothing to keep.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export const FIELDS = ['food', 'beauty', 'build', 'shop', 'law', 'clinic', 'service', 'events', 'auto', 'fit', 'stay', 'estate'];
const hash = text => createHash('sha256').update(String(text)).digest();
/** Compares hashes, so neither the length nor the first different letter shows in the time it takes. */
export const same = (given, wanted) => timingSafeEqual(hash(given), hash(wanted));

const whole = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;

/** An order as sent by a phone, or null. Only checked numbers are copied out, so nothing else can travel on. */
export function readOrder(body) {
  const { items, when } = body;
  if (!whole(when, 0, 9) || !Array.isArray(items) || !items.length || items.length > 8) return null;
  const seen = new Set();
  for (const pair of items) {
    if (!Array.isArray(pair) || pair.length !== 2 || !whole(pair[0], 0, 7) || !whole(pair[1], 1, 9) || seen.has(pair[0])) return null;
    seen.add(pair[0]);
  }
  return { items: items.map(([index, count]) => [index, count]), when };
}

// The caps protect the other sites: an open stream holds two of the 1,536 connections nginx has for all of them together.
// When the room is full the page simply does not show the code.
export function createRooms({ ttl = 30 * 60_000, grace = 3 * 60_000, beat = 20_000, sweep = 5_000, maxRooms = 120, maxStreams = 160, perRoom = 24, maxOrders = 5 } = {}) {
  const rooms = new Map();
  let streams = 0;

  const write = (res, text) => {
    if (res.destroyed || res.writableEnded) return;
    // A phone that stopped reading must not pile up memory here. It reconnects and gets what it missed.
    if (res.writableLength > 32_768) { res.destroy(); return; }
    res.write(text);
  };
  const line = (event, data, id) => `${id ? `id: ${id}\n` : ''}event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  const tell = (room, text, except) => { for (const res of room.streams.keys()) if (res !== except) write(res, text); };
  const count = (room, role) => { let n = 0; for (const r of room.streams.values()) if (r === role) n++; return n; };
  // Orders and confirmations are numbered (the SSE id), so a browser that reconnects says which one it saw last.
  const record = (room, event, data) => { const entry = { id: room.log.length + 1, event, data }; room.log.push(entry); tell(room, line(event, data, entry.id)); };

  function end(room) {
    if (!rooms.delete(room.id)) return;
    for (const res of room.streams.keys()) { write(res, line('bye', {})); res.end(); }
  }

  const beating = setInterval(() => { for (const room of rooms.values()) tell(room, ':\n\n'); }, beat);
  const sweeping = setInterval(() => {
    const now = Date.now();
    for (const room of rooms.values()) if (now >= room.ends || (room.alone && now - room.alone >= grace)) end(room);
  }, sweep);
  beating.unref(); sweeping.unref();

  return {
    get size() { return rooms.size; },
    get streams() { return streams; },
    get: id => { const room = rooms.get(id); return room && Date.now() < room.ends ? room : null; },
    open(field) {
      if (rooms.size >= maxRooms) return null;
      const id = randomBytes(9).toString('base64url'), key = randomBytes(24).toString('base64url'), now = Date.now();   // 12 letters: a short code scans faster
      rooms.set(id, { id, field, key: hash(key), ends: now + ttl, alone: now, streams: new Map(), log: [], orders: 0, confirmed: new Set() });
      return { id, key, ttl: Math.round(ttl / 1000) };
    },
    isHost: (room, key) => typeof key === 'string' && timingSafeEqual(hash(key), room.key),
    hasSpace: room => streams < maxStreams && room.streams.size < perRoom,

    listen(room, role, res, lastSeen = 0) {
      streams++; room.streams.set(res, role);
      if (role === 'host') room.alone = 0;
      res.on('close', () => {
        streams--; room.streams.delete(res);
        if (role === 'host') { if (!count(room, 'host')) room.alone = Date.now(); }
        else tell(room, line('left', { guests: count(room, 'guest') }));
      });
      const guests = count(room, 'guest');
      write(res, `retry: 2500\n\n${line('hello', { field: room.field, guests })}`);
      // Back after a break: everything missed. New here: the last order and, if it came, its confirmation.
      const last = room.orders;
      for (const { id, event, data } of room.log) if (lastSeen ? id > lastSeen : data.n === last) write(res, line(event, data, id));
      if (role === 'guest') tell(room, line('joined', { guests }), res);
    },
    /** The order's number, or 0 when the room has had enough. */
    order(room, { items, when }) {
      if (room.orders >= maxOrders) return 0;
      const n = ++room.orders;
      record(room, 'order', { n, items, when });
      return n;
    },
    /** Is a screen looking right now? */
    hasHost: room => count(room, 'host') > 0,
    confirm(room, n) {
      if (!whole(n, 1, room.orders)) return false;
      if (!room.confirmed.has(n)) { room.confirmed.add(n); record(room, 'confirm', { n }); }
      return true;
    },
    close() { clearInterval(beating); clearInterval(sweeping); for (const room of [...rooms.values()]) end(room); },
  };
}
