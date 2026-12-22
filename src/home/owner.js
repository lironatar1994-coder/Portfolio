// The other side of the counter: the owner's screen. An order sent from the instant site lands here, the owner approves
// it, and the customer's phone answers. Same browser, no server: it demonstrates the system, it does not store anything.
import { esc, icon, shekel } from './site-core.js';

const clock = (d = new Date()) => d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', hour12: false });

export function mountOwner(root, { onConfirm = () => {} } = {}) {
  let field, name, orders = [], openId = null;

  function set(next) { field = next.field; name = next.name; orders = []; openId = null; paint(); }

  function receive(order) { orders = [{ ...order, at: clock(), fresh: true }, ...orders].slice(0, 2); openId = order.id; paint(); orders[0].fresh = false; }

  function paint() {
    const o = field.owner, rows = o.earlier.slice(0, orders.length > 1 ? 1 : 2);
    const money = rows.some(r => r[3]) || orders.some(x => x.total);
    const sum = o.earlier.reduce((s, r) => s + (r[3] || 0), 0) + orders.reduce((s, x) => s + (x.total || 0), 0);
    const last = orders.find(x => x.id === openId);
    root.innerHTML = `
      <header class="bd-top"><b>${esc(name)}</b><span>מסך הניהול</span><time>${clock()}</time></header>
      <div class="bd-body">
        <section class="bd-list" aria-label="${o.board}"><h3>${o.board} היום</h3>
          <ol role="list">${orders.map(x => `<li class="bd-new${x.fresh ? ' is-fresh' : ''}${x.confirmed ? ' is-done' : ''}">
            <span class="bd-tag">${x.confirmed ? o.done : o.unit}</span>
            <strong>${esc(x.title)}</strong><small>אתם, ${x.at} · ${esc(x.when)}${x.total ? ` · ${shekel(x.total)}` : ''}</small>
            ${x.confirmed ? '' : `<button type="button" data-ok="${x.id}">${icon.check}${o.action}</button>`}</li>`).join('')}
          ${orders.length ? '' : '<li class="bd-wait"><span></span>ההזמנה שלכם תופיע כאן</li>'.replace('ההזמנה שלכם', o.waiting || 'מה שתשלחו')}
          ${rows.map(([who, what, at, total]) => `<li class="bd-old"><strong>${what}</strong><small>${who}, ${at}${total ? ` · ${shekel(total)}` : ''}</small></li>`).join('')}</ol>
        </section>
        <section class="bd-side" aria-label="הודעות ונתונים">
          <dl><div><dt>${o.board}</dt><dd>${o.earlier.length + orders.length}</dd></div>${money ? `<div><dt>סך הכול היום</dt><dd>${shekel(sum)}</dd></div>` : ''}</dl>
          <div class="bd-chat"><h3>${icon.chat} הודעה אוטומטית ללקוח</h3>${last?.confirmed ? `<p class="is-in">${esc(o.reply(last))}<small>${clock()}</small></p>` : '<p class="bd-empty">נשלחת לבד ברגע שמאשרים.</p>'}</div>
        </section>
      </div>`;
  }

  root.addEventListener('click', event => {
    const hit = event.target.closest('[data-ok]');
    if (!hit) return;
    const order = orders.find(x => x.id === +hit.dataset.ok);
    if (!order) return;
    order.confirmed = true; openId = order.id; paint(); onConfirm(order);
  });
  return { set, receive };
}
