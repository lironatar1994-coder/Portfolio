// Silent recordings of real products: they weave in when they are first seen, play only while visible, and every one
// has its own pause button. With reduced motion nothing plays until asked.
const $ = (s, r = document) => r.querySelector(s);
export function startFilms({ still }) {
  const films = [...document.querySelectorAll('.film')];
  const mark = (film, on) => { film.classList.toggle('is-paused', !on); $('.film-toggle', film).setAttribute('aria-label', on ? 'עצירת הסרטון' : 'הפעלת הסרטון'); };
  function play(film) {
    const v = $('video', film);
    if (!v.src) v.src = innerWidth < 900 && v.dataset.tall ? v.dataset.tall : v.dataset.src;
    v.play().then(() => mark(film, true)).catch(error => { if (error.name !== 'AbortError') mark(film, false); });
  }
  const seen = new IntersectionObserver(entries => entries.forEach(e => {
    const film = e.target;
    if (e.isIntersecting) film.classList.add('is-woven');
    if (!$('video', film)) return;                       // a long capture that travels by itself
    if (!e.isIntersecting) $('video', film).pause(); else if (!still && !film.dataset.held) play(film);
  }), { threshold: .25 });
  for (const film of films) {
    seen.observe(film);
    if (still) film.classList.add('is-woven');
    if (!$('video', film)) continue;
    if (still) mark(film, false);
    $('.film-toggle', film).addEventListener('click', () => {
      const v = $('video', film);
      if (v.paused) { delete film.dataset.held; play(film); } else { film.dataset.held = '1'; v.pause(); mark(film, false); }
    });
  }
}
