// The owner's page of the shared cloth. The key comes once, typed or in the link (#k=...), leaves the address at once,
// stays in this tab only and travels as a header. Names are strangers' text: they are only ever set with textContent.
const $ = s => document.querySelector(s), KEY = 'lawebs-live-key', still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const given = new URLSearchParams(location.hash.slice(1)).get('k');
if (given) sessionStorage.setItem(KEY, given);
if (location.hash) history.replaceState(null, '', location.pathname);

const desk = $('#desk'), title = $('#title'), count = $('#count'), undo = $('#undo'), form = $('#open');
const did = { weave: 'נארג', skip: 'דולג', remove: 'הוסר' };
let busy = false, shown = '', last = 0;

async function ask(path, body) {
  const key = sessionStorage.getItem(KEY) || '';
  // A key typed with the keyboard in Hebrew cannot even be sent.
  if (/[^\x21-\x7e]/.test(key)) { sessionStorage.removeItem(KEY); throw Object.assign(new Error('המפתח לא נכון. המקלדת באנגלית?'), { status: 401 }); }
  const answer = await fetch(`/live/api/admin/${path}`, {
    method: body ? 'POST' : 'GET', cache: 'no-store',
    headers: { 'x-admin-key': key, ...(body && { 'content-type': 'application/json' }) }, body: body && JSON.stringify(body),
  });
  const said = await answer.json().catch(() => ({}));
  if (said.waiting) return said;                       // also after 409: somebody else was faster, and this is how it is now
  if (answer.status === 401) sessionStorage.removeItem(KEY);
  throw Object.assign(new Error(said.error || 'אין חיבור.'), { status: answer.status });
}

const make = (tag, text, className) => { const el = document.createElement(tag); if (text) el.textContent = text; if (className) el.className = className; return el; };
function row({ id, n }, acts) {
  const li = make('li'), name = make('span', n, 'name'), box = make('div', '', 'acts');
  name.dir = 'auto'; li.dataset.id = id;
  for (const [what, words, className] of acts) {
    const button = make('button', words, className); button.type = 'button'; button.dataset.do = what; button.setAttribute('aria-label', `${words}: ${n}`);
    box.append(button);
  }
  li.append(name, ...(acts.length > 1 ? [box] : box.childNodes));
  return li;
}

function paint(state, fresh) {
  const { waiting, approved } = state, now = JSON.stringify(state);
  desk.setAttribute('aria-busy', 'false');
  if (now === shown) return;
  shown = now; form.hidden = true;
  title.textContent = waiting.length ? waiting.length === 1 ? 'שם אחד מחכה לחוט' : 'השמות שמחכים לחוט' : 'אין שמות שמחכים';
  count.textContent = `${waiting.length} מחכים, ${approved.length} ארוגים`;
  $('#waiting').replaceChildren(...waiting.map(it => row(it, [['weave', 'לארוג', 'go'], ['skip', 'לדלג']])));
  $('#approved').replaceChildren(...approved.map(it => { const li = row(it, [['remove', 'להסיר']]); if (it.id === fresh) li.classList.add('is-new'); return li; }));
  $('#woven').hidden = !approved.length;
  undo.hidden = !state.undo; last = state.undo?.id;
  if (state.undo) $('#undo p').textContent = `\u2068${state.undo.n}\u2069 ${did[state.undo.did]}`;
}
function closed(error) {
  if (error.status === 401 || error.status === 429 || !shown) {
    shown = ''; title.textContent = error.message || 'מי שם?'; count.textContent = ''; form.hidden = error.status !== 401;
    $('#waiting').replaceChildren(); $('#woven').hidden = undo.hidden = true; desk.setAttribute('aria-busy', 'false');
  } else count.textContent = error.message;            // a lost connection: what is on the screen stays
}

async function act(path, body, li) {
  if (busy) return;
  busy = true;
  const at = li && [...li.parentNode.children].indexOf(li), list = li?.parentNode.id;
  try {
    const woven = body.do === 'weave';
    li?.classList.add(woven ? 'is-woven' : 'is-gone');
    const [state] = await Promise.all([ask(path, body), woven && !still && new Promise(done => setTimeout(done, 850))]);
    paint(state, woven ? Number(li.dataset.id) : 0);
    // The keyboard stays where the work is: the same button of the next name, or the undo button.
    (list && document.querySelectorAll(`#${list} li`)[at]?.querySelector(`[data-do="${body.do}"]`) || $('#undo button')).focus({ preventScroll: true });
  } catch (error) { li?.classList.remove('is-woven', 'is-gone'); closed(error); }
  setTimeout(() => { busy = false; }, 400);           // a double tap must not reach the name that moved into this place
}
desk.addEventListener('click', event => { const button = event.target.closest('button[data-do]'), li = button?.closest('li'); if (li) act(`names/${li.dataset.id}`, { do: button.dataset.do }, li); });
form.addEventListener('submit', event => { event.preventDefault(); sessionStorage.setItem(KEY, form.key.value.trim()); form.reset(); refresh(); });
$('#undo button').addEventListener('click', () => act('undo', { id: last }));

const refresh = async () => { if (busy || document.hidden || !sessionStorage.getItem(KEY)) return; try { const state = await ask('names'); if (!busy) paint(state); } catch (error) { if (!busy) closed(error); } };
if (sessionStorage.getItem(KEY)) refresh(); else closed({ status: 401 });
document.addEventListener('visibilitychange', refresh);
setInterval(refresh, 45_000);
