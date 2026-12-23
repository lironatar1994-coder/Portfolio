// Starts the service. Settings come from the environment (server/lawebs-live.service in production):
//   PORT 3195 · STATE_DIRECTORY where cloth.db lives (else ./.data) · ADMIN_KEY opens /live/admin#k=<key> · NODE_ENV
// Locally: ADMIN_KEY=local-test node server/live.mjs, beside "npm run dev", which passes /live/ on to it.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createLive } from './app.mjs';

const { PORT = 3195, STATE_DIRECTORY, ADMIN_KEY = '', NODE_ENV, REVISION_FILE } = process.env;

// Read again now and then: a deploy that did not change this folder moves the file and does not restart the service.
let revision = 'dev', read = 0;
function currentRevision() {
  if (REVISION_FILE && Date.now() - read > 2000) { read = Date.now(); try { revision = readFileSync(REVISION_FILE, 'utf8').trim().slice(0, 40); } catch { /* keep the last one */ } }
  return revision;
}

const live = createLive({ dir: resolve(STATE_DIRECTORY || '.data'), adminKey: ADMIN_KEY.trim(), production: NODE_ENV === 'production', revision: currentRevision });
live.server.on('error', error => { console.error('live: cannot listen,', error.code); process.exit(1); });
live.server.listen(Number(PORT), '127.0.0.1', () => console.log(`live: http://127.0.0.1:${PORT}/live/ (owner page ${live.owner ? 'on' : 'off'})`));
for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => { live.close().then(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref(); });
