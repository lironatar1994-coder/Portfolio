// A pinned wall of full-screen scenes. Scrolling weaves each scene over the one before it: wide ribbons, odd ones from
// the right and even ones from the left. The first scene is simply there. Scenes are told when they are on and off.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = t => t * t * (3 - 2 * t);

export function startWall(wall, { still, enter = () => {}, leave = () => {} }) {
  const stage = wall.querySelector('.wall-stage'), scenes = [...wall.querySelectorAll('.scene')];
  if (still) return;
  let on = false, q = 0, live = -1;
  const turn = n => { if (n === live) return; if (live >= 0) leave(live); live = n; if (n >= 0) enter(n); };
  function frame() {
    if (!on) { turn(-1); return; }
    requestAnimationFrame(frame);
    const H = stage.clientHeight, target = clamp(-wall.getBoundingClientRect().top / H, 0, scenes.length);
    q += (target - q) * .17; if (Math.abs(target - q) < .0006) q = target;
    const cover = scenes.map((_, n) => n ? smooth(clamp((q - n * 1.1 + .55) / .5)) : 1);
    scenes.forEach((scene, n) => {
      const c = cover[n], next = cover[n + 1] || 0;
      scene.style.setProperty('--in', `${(c * 100.5).toFixed(2)}%`);
      scene.classList.toggle('is-in', c > 0 && next < 1); scene.classList.toggle('is-full', c >= 1);
      scene.inert = c < .9 || next > .4;
    });
    const top = cover.findLastIndex(c => c > .6);
    turn(wall.getBoundingClientRect().top < H * .45 ? top : -1);
  }
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) requestAnimationFrame(frame); }).observe(wall);
}
