// "Keep the ad": one button that turns the ad on the page into a real video of the visitor's business (adfilm.js), then
// hands it to WhatsApp or saves it. Everything is made in the browser. The film code loads only when it is asked for.
const words = { idle: 'לשמור את הסרטון', busy: 'אורגים סרטון', share: 'לשלוח את הסרטון', saved: 'נשמר אצלכם', failed: 'לא הצליח. לנסות שוב' };

export function startKeep(button) {
  if (!('VideoEncoder' in window) && !('MediaRecorder' in window)) { button.hidden = true; return { dress() {} }; }
  const label = button.querySelector('span');
  let biz = null, state = 'idle', file = null, stop = null, tools = null;
  const show = (next, part = 0) => { state = next; button.dataset.state = next; button.style.setProperty('--part', part); label.textContent = next === 'busy' && part > .02 ? `${words.busy} ${Math.round(part * 100)}%` : words[next]; };

  button.addEventListener('click', async () => {
    if (state === 'busy' || !biz) return;
    if (file) { try { show(await tools.shareFilm(file) === 'saved' ? 'saved' : 'share'); } catch { show('share'); } return; }
    show('busy'); stop = new AbortController();
    const mine = biz, signal = stop.signal;
    try {
      tools ||= await import('./adfilm.js');
      if (!tools.canFilm()) { button.hidden = true; return; }
      const made = await tools.filmAd({ ...mine, signal, onProgress: part => { if (!signal.aborted) show('busy', part); } });
      if (signal.aborted) return;
      file = made;
      // A phone opens its share sheet only from a fresh tap. A computer can simply save.
      if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer:coarse)').matches) show('share');
      else { await tools.shareFilm(file); show('saved'); }
    } catch (error) { if (!signal.aborted) { console.warn('ad film', error); show('failed'); } }
  });
  show('idle');
  return { dress({ name, field }) { if (biz?.name === name && biz.field === field) return; biz = { name, field }; stop?.abort(); file = null; show('idle'); } };
}
