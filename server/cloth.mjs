// The shared cloth: business names people chose to leave, shown only after the owner approves each one.
// One SQLite file (node:sqlite, no packages). A refused or removed name is deleted once the owner can no longer undo it,
// because the privacy page promises so. Who sent a name is never written down.
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { limiter, wide } from './limits.mjs';
import { threadOf } from './names.mjs';

// Real, public projects of the studio, so the cloth is never empty. Woven once: a seed the owner removes stays removed.
const SEEDS = ['דפוס ראובן', 'קורל אירועים', 'מרים זליג', 'פנחס רצון', 'עלינו', 'סדר', 'BestPresent', 'PDF Studio', 'SHAY', 'LA webs'];
const MOVES = { weave: ['waiting', 'approved'], skip: ['waiting', 'skipped'], remove: ['approved', 'removed'] };
const DAY = 24 * 60 * 60_000;

export function createCloth({ dir, perDay = 5, maxWaiting = 300, shown = 5000, undoFor = 60 * 60_000 }) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(dir, 'cloth.db'));
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=3000; PRAGMA secure_delete=ON;
    CREATE TABLE IF NOT EXISTS names(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, thread TEXT NOT NULL UNIQUE,
      state TEXT NOT NULL CHECK(state IN ('waiting','approved','skipped','removed')), sent INTEGER NOT NULL, woven INTEGER);
    CREATE INDEX IF NOT EXISTS names_state ON names(state, woven, id);
    CREATE TABLE IF NOT EXISTS notes(key TEXT PRIMARY KEY, value TEXT NOT NULL);`);
  const q = Object.fromEntries(Object.entries({
    note: 'SELECT value FROM notes WHERE key=?', keep: 'INSERT INTO notes VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', drop: 'DELETE FROM notes WHERE key=?',
    known: 'SELECT id FROM names WHERE thread=?', add: 'INSERT INTO names(name,thread,state,sent,woven) VALUES(?,?,?,?,?)',
    one: 'SELECT id,name,state,woven FROM names WHERE id=?', move: 'UPDATE names SET state=?, woven=? WHERE id=?',
    count: 'SELECT count(*) AS n FROM names WHERE state=?', waiting: "SELECT id,name AS n FROM names WHERE state='waiting' ORDER BY id",
    approved: "SELECT id,name AS n FROM names WHERE state='approved' ORDER BY woven DESC, id DESC LIMIT ?",
    gone: "DELETE FROM names WHERE state IN ('skipped','removed') AND id<>?",
  }).map(([name, sql]) => [name, db.prepare(sql)]));
  const count = state => q.count.get(state).n, note = key => q.note.get(key)?.value;
  const all = work => { db.exec('BEGIN IMMEDIATE'); try { const out = work(); db.exec('COMMIT'); return out; } catch (error) { db.exec('ROLLBACK'); throw error; } };

  if (!note('seeded')) all(() => {
    const now = Date.now();
    SEEDS.forEach((name, i) => { if (!q.known.get(threadOf(name))) q.add.run(name, threadOf(name), 'approved', now, now - SEEDS.length + i); });
    q.keep.run('seeded', String(now));
  });

  // The daily limit lives in memory only, like every other limit here. A restart forgets it, and that is fine.
  const sent = limiter(perDay, DAY);

  let page = null;                                         // the public answer, made once per change
  function publicPage() {
    if (page) return page;
    // The newest are kept and shown in the order they were woven, so a name does not jump when another one joins.
    const body = JSON.stringify({ names: q.approved.all(shown).reverse().map(({ n }) => ({ n })), count: count('approved') });
    return page = { body, etag: `"${createHash('sha256').update(body).digest('base64url').slice(0, 22)}"` };
  }

  function lastMove() {
    const last = JSON.parse(note('last') || 'null');
    return last && Date.now() - last.at < undoFor && q.one.get(last.id)?.state === last.to ? last : null;
  }

  /** Deletes what was refused or removed, except the one move the owner may still undo. Nothing stays in the WAL either. */
  function tidy() {
    sent.sweep();
    if (q.gone.run(lastMove()?.id ?? 0).changes) db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  }
  tidy();

  return {
    publicPage, tidy,
    /** 'ok' (also for a name that is already known), 'today' (this visitor sent enough) or 'full' (too many waiting). */
    offer(name, address, limited = true) {
      const thread = threadOf(name);
      if (q.known.get(thread)) return 'ok';
      if (count('waiting') >= maxWaiting) return 'full';
      if (limited && !sent.take(wide(address))) return 'today';
      q.add.run(name, thread, 'waiting', Date.now(), null);
      return 'ok';
    },
    desk() {
      const last = lastMove();
      return { waiting: q.waiting.all(), approved: q.approved.all(2000), undo: last && { id: last.id, n: q.one.get(last.id).name, did: last.did } };
    },
    /** weave, skip or remove. False when the name is no longer where the owner saw it. */
    move(id, did) {
      const [from, to] = MOVES[did], row = q.one.get(id);
      if (row?.state !== from) return false;
      all(() => { q.move.run(to, to === 'approved' ? Date.now() : row.woven, id); q.keep.run('last', JSON.stringify({ id, did, from, to, woven: row.woven, at: Date.now() })); });
      page = null; tidy(); return true;
    },
    /** Only the move the owner sees on the screen: another device may have made a newer one. */
    undo(id) {
      const last = lastMove();
      if (!last || last.id !== id) return false;
      all(() => { q.move.run(last.from, last.woven, last.id); q.drop.run('last'); });
      page = null; return true;
    },
    close() { db.close(); },
  };
}
