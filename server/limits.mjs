// Who is asking, and how often. Addresses stay in memory for one window and are never logged or stored.
import { isIP } from 'node:net';

/** At most `max` per key in each window of `ms`. The number of keys is capped too, so a flood cannot fill the memory. */
export function limiter(max, ms, keys = 20_000) {
  const seen = new Map();
  const sweep = (now = Date.now()) => { for (const [key, w] of seen) if (w.until <= now) seen.delete(key); };
  const live = (key, now) => { const w = seen.get(key); return w && w.until > now ? w : null; };
  return {
    sweep,
    full: key => (live(key, Date.now())?.n ?? 0) >= max,
    take(key) {
      const now = Date.now();
      let w = live(key, now);
      if (!w) { if (seen.size >= keys && !seen.has(key)) return false; seen.set(key, w = { n: 0, until: now + ms }); }
      if (w.n >= max) return false;
      w.n++; return true;
    },
  };
}

const plain = address => address.replace(/%.*$/, '').replace(/^::ffff:(?=\d+\.)/i, '');
export const loopback = address => address === '::1' || address.startsWith('127.');

/** One home gets a whole IPv6 /64, so counting full addresses would count nothing. */
function network(address) {
  if (isIP(address) !== 6) return address;
  const [head, tail] = address.toLowerCase().split('::'), left = head ? head.split(':') : [], right = tail ? tail.split(':') : [];
  const all = tail === undefined ? left : [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right];
  return `${all.slice(0, 4).map(part => part.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}

/** For what an owner has to clear by hand: one line can hold thousands of /64 networks, so its whole /48 counts as one. */
export const wide = who => who.endsWith('::/64') ? `${who.split(':').slice(0, 3).join(':')}::/48` : who;

/** The visitor's address. X-Real-IP is believed only from this machine, where Nginx sets it on every request. */
export function visitor(req) {
  const peer = plain(req.socket.remoteAddress || ''), passed = req.headers['x-real-ip'];
  if (loopback(peer) && typeof passed === 'string' && isIP(passed.trim())) return network(plain(passed.trim()));
  return loopback(peer) ? peer : network(peer);
}
