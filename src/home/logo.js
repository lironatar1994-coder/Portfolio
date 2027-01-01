// The logo, written with one rope. It enters from above, writes L, A, w, e, b, s without being cut, and leaves below:
// thick where it is a letter, a thin thread where it crosses from one letter to the next. The letters keep the
// proportions of Miriam Libre 700, a little narrower. This file is only numbers, so the page carries the logo as an SVG
// that is there in the first frame (page.mjs) and the drawn rope (rope.js) lies on exactly the same points.
/** Points along a path of M, L, H, V, Q and C, close together. */
export function trace(d) {
  const out = []; let x = 0, y = 0;
  for (const [, c, rest] of d.matchAll(/([MLHVQC])([^MLHVQC]*)/g)) {
    const n = (rest.match(/-?[\d.]+/g) || []).map(Number);
    if (c === 'M') { [x, y] = n; out.push([x, y]); continue; }
    const p = c === 'H' ? [n[0], y] : c === 'V' ? [x, n[0]] : n, a = [x, y], end = p.slice(-2), far = Math.hypot(end[0] - x, end[1] - y), steps = c === 'Q' || c === 'C' ? 26 : Math.max(2, Math.ceil(far / 4));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, u = 1 - t;
      out.push(c === 'Q' ? [0, 1].map(k => u * u * a[k] + 2 * u * t * p[k] + t * t * p[2 + k]) : c === 'C' ? [0, 1].map(k => u ** 3 * a[k] + 3 * u * u * t * p[k] + 3 * u * t * t * p[2 + k] + t ** 3 * p[4 + k]) : [0, 1].map(k => u * a[k] + t * end[k]));
    }
    [x, y] = end;
  }
  return out;
}
/** A line with its corners turned on a circle of radius r, as a rope turns them. */
const bent = (pts, r) => pts.map(([x, y], i) => {
  if (!i) return `M${x} ${y}`; if (i === pts.length - 1) return `L${x} ${y}`;
  const way = ([a, b]) => { const l = Math.hypot(a - x, b - y); return [(a - x) / l, (b - y) / l, l]; }, [ax, ay, al] = way(pts[i - 1]), [bx, by, bl] = way(pts[i + 1]);
  const half = Math.acos(ax * bx + ay * by) / 2, far = Math.min(r / Math.tan(half), al * .48, bl * .48), pull = 4 / 3 * Math.tan((Math.PI / 2 - half) / 2) * far * Math.tan(half), at = (ux, uy, d) => `${x + ux * d} ${y + uy * d}`;
  return `L${at(ax, ay, far)}C${at(ax, ay, far - pull)} ${at(bx, by, far - pull)} ${at(bx, by, far)}`;
}).join('');

// One hundred is the height of a capital, or of a small letter. y runs down.
const L = [48, bent([[0, 0], [0, 100], [48, 100]], 15)];
const A = [74, bent([[0, 100], [37, -11], [74, 100]], 6.6)], BAR = [[13, 68], [61, 68]];
const w = [88, bent([[0, 0], [22.5, 115], [44, -8], [65.5, 115], [88, 0]], 7)];
const e = [70, 'M8 54H58Q70 54 70 43C68 16 56 0 35 0C13 0 0 18 0 50C0 82 14 100 37 100C51 100 61 95 69 84'];
const b = [72, 'M0 36C2 14 16 0 36 0C58 0 72 18 72 50C72 82 58 100 36 100C14 100 0 84 0 58V-60'];
const s = [64, 'M64 19C58 6 47 0 34 0C15 0 3 11 3 26C3 42 16 47 33 50C52 54 65 59 65 75C65 91 51 100 33 100C17 100 6 93 0 80'];

/**
 * The whole rope for one layout. tall: LA over webs. wide: one line.
 * Returns the size of the picture, its points [x, y, half of the thickness] at equal steps, and the two widths.
 */
export function logoRope(kind, step = 2.5) {
  const tall = kind === 'tall', cap = tall ? 2.32 : 3.0, low = tall ? .98 : 1.9, up = tall ? 1.09 : 1, T = tall ? 29 : 38, t = tall ? 18.5 : 31, thin = tall ? 4.2 : 6, pad = T / 2 + 1;
  const parts = [];                                                   // [points, thickness]
  const put = ([, d], x, y, k, thick) => parts.push([trace(d).map(([u, v]) => [x + u * k, y + v * k * up]), thick]);
  const last = () => { const p = parts.at(-1)[0], [q, r] = [p.at(-3), p.at(-1)], l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [r, [(r[0] - q[0]) / l, (r[1] - q[1]) / l]]; };
  /** The thin thread from the end of one letter to the beginning of the next: the next letter is laid first, to know where it starts. */
  const then = (shape, x, y, k, thick, reach = [14, 14], through = null) => {
    const [from, dir] = last(); put(shape, x, y, k, thick); const next = parts.pop(), [p, q] = [next[0][0], next[0][2]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    const c1 = [from[0] + dir[0] * reach[0], from[1] + dir[1] * reach[0]], c2 = [p[0] - d[0] * reach[1], p[1] - d[1] * reach[1]];
    parts.push([trace(through ? through(from, c1, c2, p) : `M${from}C${c1} ${c2} ${p}`), thin], next);
  };
  const H = 100 * cap * up, x0 = pad, y0 = pad, ax = x0 + (48 + (tall ? 13 : 14)) * cap, bar = flip => [0, bent((flip ? [...BAR].reverse() : BAR), 1)];
  put(L, x0, y0, cap, T); then(A, ax, y0, cap, T, [cap * 4, cap * 5]);
  let wx, wy;
  if (tall) {
    // out at the right foot, back in as the bar, and down in front of the L to the second line
    then(bar(true), ax, y0, cap, T * .86, [cap * 17, cap * 21]);
    wx = x0 - 1; wy = y0 + H + T / 2 + 34;
    then(w, wx, wy, low, t, [0, 0], (from, c1, c2, p) => `M${from}C${from[0] - 34} ${from[1]} ${from[0] - 40} ${from[1] + 52} ${from[0] - 52} ${y0 + H + 8}C${from[0] - 66} ${y0 + H + 54} ${p[0] + 14} ${p[1] - 42} ${p}`);
  } else {
    then(bar(false), ax, y0, cap, T * .86, [0, 0], (from, c1, c2, p) => `M${from}C${from[0] + 10} ${from[1] + 44} ${p[0] + 60} ${from[1] + 52} ${p[0] - 34} ${from[1] + 20}C${p[0] - 66} ${from[1] + 2} ${p[0] - 44} ${p[1]} ${p}`);
    wx = ax + 74 * cap + 82; wy = y0 + H - 100 * low;
    then(w, wx, wy, low, t, [60, 34]);
  }
  const gap = tall ? 16.5 : 17; let x = wx + (88 + gap - 1) * low;
  then(e, x, wy, low, t, [low * 20, low * 20]); x += (70 + gap) * low;
  then(b, x, wy, low, t, [low * 13, low * 40]); x += (72 + gap) * low;
  then(s, x, wy, low, t, [0, 0], (from, c1, c2, p) => { const q = (u, v) => `${from[0] + u * low} ${from[1] + v * low}`; return `M${from}C${q(2, -30)} ${q(56, -30)} ${q(90, 6)}C${q(118, 36)} ${p[0] + 40 * low} ${p[1] + 12 * low} ${p}`; });
  // the free end
  const [end] = last(); parts.push([trace(`M${end}C${end[0] - 12 * low} ${end[1] + 14 * low} ${end[0] - 4 * low} ${end[1] + 44 * low} ${end[0] + 30 * low} ${end[1] + 42 * low}C${end[0] + 50 * low} ${end[1] + 41 * low} ${end[0] + 58 * low} ${end[1] + 36 * low} ${end[0] + 66 * low} ${end[1] + 30 * low}`), thin]);

  // one line at equal steps, with a round shoulder wherever the thread becomes a letter
  const line = []; let at = 0, prev = null; const spans = [];
  for (const [pts, thick] of parts) { const from = at; for (const p of pts) { if (prev) { const far = Math.hypot(p[0] - prev[0], p[1] - prev[1]); if (far < 1e-6) continue; at += far; } line.push([...p, at]); prev = p; } spans.push([from, at, thick]); }
  const width = d => { const s = spans.find(s => d <= s[1]) || spans.at(-1); if (s[2] === thin) return thin; const near = Math.min(d - s[0], s[1] - d) / (s[2] * .52); return thin + (s[2] - thin) * (near >= 1 ? 1 : Math.sqrt(1 - (1 - near) ** 2)); };
  const n = Math.round(at / step), points = []; let i = 0;
  for (let k = 0; k <= n; k++) { const d = Math.min(at, k * at / n); while (i < line.length - 2 && line[i + 1][2] < d) i++; const a = line[i], c = line[i + 1], f = (d - a[2]) / (c[2] - a[2] || 1); points.push([a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f, width(d) / 2]); }
  const W = Math.max(...points.map(p => p[0])) + (tall ? 3 : 4), Hh = Math.max(...points.map(p => p[1])) + 4;
  return { w: Math.ceil(W), h: Math.ceil(Hh), points, long: at, la: spans[4][1], stem: x0, T, t, thin };                                  // la: the length at which LA ends and webs begins
}

/** The same rope as a still picture, small enough to come with the page: a dark edge, the dye, and the twist of its strands. LA is bone, webs is scarlet, and so are the threads between the letters. */
const INKS = [{ edge: '#8a0d13', body: '#c4151a', shade: '#70070e', light: '#ea342d' }, { edge: '#6d4a42', body: '#d3bba9', shade: '#8f6d60', light: '#fff1e3' }];
export function logoSvg(kind, cls) {
  const step = kind === 'tall' ? 2.5 : 4, { w, h, points, T, la, long } = logoRope(kind, step), q = Math.round, each = long / (points.length - 1);
  // runs of one width, each with only the points that bend it
  const thin = pts => { if (pts.length < 3) return pts; const [a, c] = [pts[0], pts.at(-1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; let far = 0, at = 0; pts.forEach((p, i) => { const d = Math.abs((c[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (c[1] - a[1])) / l; if (d > far) { far = d; at = i; } }); return far < T * .014 ? [a, c] : [...thin(pts.slice(0, at + 1)).slice(0, -1), ...thin(pts.slice(at))]; };
  const wide = p => Math.round(p[2]) * 2, bone = (p, i) => i * each < la && p[2] >= 5 ? 1 : 0, key = i => `${bone(points[i], i)}|${wide(points[i])}`, runs = new Map(); let from = 0;
  points.forEach((p, i) => { if (i && (i === points.length - 1 || key(i + 1) !== key(i))) { let x = 0, y = 0; const d = thin(points.slice(from, i + 1)).map(([a, c], n) => { const u = q(a * 10), v = q(c * 10), cmd = n ? `l${u - x} ${v - y}` : `M${u} ${v}`; x = u; y = v; return cmd; }).join(''); runs.set(key(i), (runs.get(key(i)) || '') + d.replace(/ -/g, '-')); from = i; } });
  const light = ['', ''], shade = ['', '']; let turn = 0;
  points.forEach(([x, y, r], i) => {
    turn += step / Math.max(1, r); if (r < 5 || turn < 1.02) return; turn = 0;
    const a = points[i - 1], c = points[Math.min(points.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = -(c[1] - a[1]) / l, ny = (c[0] - a[0]) / l, tx = -ny, ty = nx, lean = .62;
    const mark = (ox, m) => `M${q((x + tx * ox - nx * r * m - tx * r * m * lean) * 10)} ${q((y + ty * ox - ny * r * m - ty * r * m * lean) * 10)}l${q((nx * r * m * 2 + tx * r * m * 2 * lean) * 10)} ${q((ny * r * m * 2 + ty * r * m * 2 * lean) * 10)}`;
    const k = bone([x, y, r], i); light[k] += mark(0, .52); shade[k] += mark(r * .5, .84);
  });
  const body = (ink, f, k) => `<g stroke="${ink}">${[...runs].filter(([id]) => +id[0] === k).map(([id, d]) => `<path stroke-width="${q(id.slice(2) * f * 10)}" d="${d}"/>`).join('')}</g>`;
  // the scarlet last: its threads cross over the letters
  const paint = k => `${body(INKS[k].edge, 1, k)}${body(INKS[k].body, .82, k)}<path stroke="${INKS[k].shade}" stroke-width="${q(T * .9)}" d="${shade[k]}"/><path stroke="${INKS[k].light}" stroke-width="${q(T * 1.3)}" d="${light[k]}"/>`;
  return `<svg class="${cls}" viewBox="0 0 ${w * 10} ${h * 10}" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${paint(1)}${paint(0)}</svg>`;
}
