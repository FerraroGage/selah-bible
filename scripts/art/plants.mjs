// Draws Selah's plants: every petal, vein and stamen is worked out here, the same way each time.
// Colours are names ("bloom", "leaf"), so the app can dress them for paper or night.

/** A small repeatable random number maker, so the same seed always grows the same flower. */
export function rng(seed) {
  let a = seed * 2654435761 >>> 0;
  const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.in = (lo, hi) => lo + (hi - lo) * f();
  return f;
}
export const n = (x) => +x.toFixed(1);
const rad = (d) => (d * Math.PI) / 180;
const polar = (a, r) => [Math.sin(rad(a)) * r, -Math.cos(rad(a)) * r]; // 0 is up, clockwise

/** A smooth line through points. */
export function through(p, closed = false) {
  const at = (i) => (closed ? p[(i + p.length) % p.length] : p[Math.max(0, Math.min(p.length - 1, i))]);
  let d = `M${n(p[0][0])} ${n(p[0][1])}`;
  for (let i = 0; i < (closed ? p.length : p.length - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
const fill = (d, c, o) => `<path d="${d}" class="f-${c}"${o ? ` opacity="${o}"` : ''}/>`;
const line = (d, c, w, o) => `<path d="${d}" class="s-${c}" stroke-width="${w}"${o ? ` opacity="${o}"` : ''}/>`;
const dot = (x, y, r, c, o) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" class="f-${c}"${o ? ` opacity="${o}"` : ''}/>`;
export const put = (s, x, y, rot = 0, sc = 1, flip = 1) => `<g transform="translate(${n(x)} ${n(y)})${rot ? ` rotate(${n(rot)})` : ''}${sc !== 1 || flip !== 1 ? ` scale(${+(sc * flip).toFixed(3)} ${+sc.toFixed(3)})` : ''}">${s}</g>`;

/** Points along a stem, with the direction it is heading (0 up, clockwise). */
export function stem(x0, y0, x1, y1, bend, steps = 12) {
  const mx = (x0 + x1) / 2 - (y1 - y0) * bend, my = (y0 + y1) / 2 + (x1 - x0) * bend, out = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    const x = u * u * x0 + 2 * u * t * mx + t * t * x1, y = u * u * y0 + 2 * u * t * my + t * t * y1;
    const dx = 2 * u * (mx - x0) + 2 * t * (x1 - mx), dy = 2 * u * (my - y0) + 2 * t * (y1 - my);
    out.push([x, y, (Math.atan2(dx, -dy) * 180) / Math.PI]);
  }
  return out;
}
const tapered = (pts, w0, w1, c) => {
  const L = [], R = [];
  pts.forEach(([x, y, a], i) => { const w = (w0 + (w1 - w0) * (i / (pts.length - 1))) / 2, [dx, dy] = polar(a + 90, w); L.push([x + dx, y + dy]); R.unshift([x - dx, y - dy]); });
  return fill(through([...L, ...R], true), c);
};

// ---------- crown anemone, the red "lily of the field" ----------
/** One petal pointing up from 0,0: a broad spoon with a wavy lip. `w` is half its width. */
function petal(r, len, w, { back = false } = {}) {
  const lean = r.in(-3, 3), side = (s) => [[0.07, 0], [0.24, 0.1], [0.6, 0.3], [0.92, 0.55], [0.95, 0.78], [0.62, 0.95]].map(([a, b]) => [s * a * w * r.in(0.95, 1.05) + lean * b, -len * b * r.in(0.985, 1.015)]);
  const L = side(-1), R = side(1).reverse(), tip = [[-w * 0.2 + lean, -len * r.in(0.98, 1.04)], [w * 0.22 + lean, -len * r.in(0.97, 1.03)]];
  const edge = through([...L, ...tip, ...R], true);
  let s = fill(edge, back ? 'bloom-deep' : 'bloom');
  // the shaded side, and light caught along the other
  const dark = [[0, 0], [w * 0.3, -len * 0.3], [w * 0.52, -len * 0.62], [w * 0.4 + lean, -len * 0.9], [w * 0.62 + lean, -len * 0.92], [w * 0.92 + lean * 0.7, -len * 0.74], [w * 0.88, -len * 0.52], [w * 0.52, -len * 0.27]];
  s += fill(through(dark, true), back ? 'bloom-shade' : 'bloom-deep', back ? 0.55 : 0.6);
  if (!back) s += fill(through([[-w * 0.3, -len * 0.42], [-w * 0.66, -len * 0.56], [-w * 0.72 + lean * 0.7, -len * 0.75], [-w * 0.42 + lean, -len * 0.9], [-w * 0.36 + lean * 0.6, -len * 0.68]], true), 'bloom-light', 0.75);
  // veins run from the heart and spread toward the lip
  for (const i of [-4, -2, 0, 2, 4, -3, -1, 1, 3]) {
    const t = i / 4.6, reach = r.in(0.74, 0.92) - Math.abs(t) * 0.12;
    s += line(through([[t * w * 0.16, -len * 0.2], [t * w * 0.62, -len * 0.5], [t * w * 0.82 + lean * 0.7, -len * reach]]), i % 2 ? 'bloom-shade' : 'bloom-deep', i % 2 ? 0.45 : 0.6, back ? 0.5 : 0.7);
  }
  return s;
}
const halo = (w, len) => fill(through([[-w * 0.1, 0], [-w * 0.42, -len * 0.27], [-w * 0.2, -len * 0.37], [0, -len * 0.33], [w * 0.22, -len * 0.38], [w * 0.42, -len * 0.27], [w * 0.1, 0]], true), 'heart-pale', 0.95);

function eye(r, size) {
  let s = '', threads = '', tips = '', seeds = '';
  for (let i = 0; i < 46; i++) { // stamens in two rings
    const a = i * (360 / 46) + r.in(-4, 4), far = size * (i % 2 ? r.in(1.75, 2.15) : r.in(1.3, 1.6));
    const [x, y] = polar(a, far), [x0, y0] = polar(a, size * 0.7);
    threads += `M${n(x0)} ${n(y0)}L${n(x)} ${n(y)}`;
    const [ex, ey] = polar(a, size * 0.14);
    tips += `M${n(x - ex)} ${n(y - ey)}L${n(x + ex)} ${n(y + ey)}`;
  }
  s += line(threads, 'heart', 0.45) + line(tips, 'heart', n(size * 0.22));
  s += dot(0, 0, n(size), 'heart');
  for (let i = 0; i < 34; i++) { // the seeds packed in the middle, in the spiral sunflowers use
    const d = size * 0.92 * Math.sqrt((i + 0.5) / 34), [x, y] = polar(i * 137.5, d);
    seeds += `M${n(x)} ${n(y)}h.01`;
  }
  return s + line(seeds, 'heart-spark', n(size * 0.15), 0.85);
}

/** Facing you, about 100 across. */
export function anemone(seed) {
  const r = rng(seed), start = r.in(0, 60);
  let s = '';
  const ring = (count, off, len, w, back) => { for (let i = 0; i < count; i++) s += `<g transform="rotate(${n(start + off + i * (360 / count) + r.in(-5, 5))})">${petal(r, len * r.in(0.95, 1.05), w, { back })}</g>`; };
  ring(5, 36, 49, 21, true);
  ring(5, 0, 46, 22, false);
  for (let i = 0; i < 5; i++) s += `<g transform="rotate(${n(start + i * 72)})">${halo(22, 46)}</g>`;
  return s + eye(r, 7.6);
}
/** Seen from the side: a cup on its stem at 0,0, opening upward, about 70 across. */
export function anemoneSide(seed) {
  const r = rng(seed);
  let s = '';
  for (const [a, l] of [[-52, 40], [50, 41], [-20, 46], [22, 47]]) s += `<g transform="rotate(${a + r.in(-4, 4)})">${petal(r, l, 17, { back: true })}</g>`;
  s += put(eye(r, 5.4), 0, -30, 0, 0.8);
  for (const [a, l, w] of [[-40, 38, 17], [39, 37, 17], [0, 36, 21]]) s += `<g transform="rotate(${a + r.in(-3, 3)})">${petal(r, l, w)}</g>`;
  return s;
}
/** A bud nodding on its stem at 0,0, pointing up. */
export function bud(seed) {
  const r = rng(seed);
  let s = '';
  for (const a of [-17, 17]) s += `<g transform="rotate(${a})">${petal(r, 25, 9, { back: true })}</g>`;
  s += petal(r, 26, 9.5);
  for (const a of [-34, -14, 12, 33]) s += `<g transform="rotate(${a})">${blade(r, r.in(12, 17), 2.6, 'leaf')}</g>`;
  return s;
}
/** Turns and moves a path itself, so many small leaves can be drawn as one shape. Only for paths with absolute M, C, Q, L and Z. */
const moved = (d, x, y, rot) => { const c = Math.cos(rad(rot)), k = Math.sin(rad(rot)); return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${n(x + a * c - b * k)} ${n(y + a * k + b * c)}`); };
/** Gathers blades by colour and gives them back as a few paths. */
function bunch() {
  const by = { leaf: '', 'leaf-light': '' };
  let ribs = '';
  return {
    add(r, len, w, c, x, y, rot) { const [, body, rib] = blade(r, len, w, c).match(/d="([^"]+)".*d="([^"]+)"/); by[c] += moved(body, x, y, rot); ribs += moved(rib, x, y, rot); },
    done: () => fill(by.leaf, 'leaf') + fill(by['leaf-light'], 'leaf-light') + line(ribs, 'leaf-deep', 0.5, 0.8),
  };
}
function blade(r, len, w, c) {
  const k = r.in(-1.5, 1.5);
  return fill(through([[0, 0], [-w * 0.8, -len * 0.35], [-w * 0.6 + k, -len * 0.7], [k * 1.4, -len], [w * 0.6 + k, -len * 0.68], [w * 0.8, -len * 0.33]], true), c) + line(`M0 0Q${n(k * 0.3)} ${n(-len * 0.5)} ${n(k * 1.2)} ${n(-len * 0.88)}`, 'leaf-deep', 0.5, 0.8);
}
/** The feathery leaf anemones have, pointing up from 0,0. */
export function feather(seed, len = 46) {
  const r = rng(seed), mid = stem(0, 0, r.in(-6, 6), -len, r.in(-0.12, 0.12), 10);
  const b = bunch();
  mid.forEach(([x, y, a], i) => {
    if (i < 2) return;
    const l = len * 0.36 * Math.sin((i / 10) * Math.PI * 0.86 + 0.35);
    for (const side of [-1, 1]) {
      const turn = a + side * r.in(38, 54), [ex, ey] = polar(turn, l * 0.55);
      b.add(r, l, 2.4, side < 0 ? 'leaf' : 'leaf-light', x, y, turn);
      if (l > 7) { b.add(r, l * 0.52, 1.8, 'leaf', x + ex, y + ey, turn - side * 34); b.add(r, l * 0.46, 1.6, 'leaf-light', x + ex * 0.8, y + ey * 0.8, turn + side * 32); }
    }
  });
  const [x, y, a] = mid.at(-1);
  b.add(r, len * 0.24, 2.4, 'leaf', x, y, a);
  return line(through(mid), 'leaf-deep', 1.1) + b.done();
}
/** The ruff of leaves just under a flower. */
const ruff = (seed) => { const r = rng(seed), b = bunch(); for (const a of [-74, -40, 38, 72]) { b.add(r, 15, 2.7, a < 0 ? 'leaf' : 'leaf-light', 0, 0, a); b.add(r, 10, 2, 'leaf', ...polar(a, 5), a - 24); } return b.done(); };

/** A whole plant standing on 0,0. `head` and `leafy` are ready-made parts, so a field of flowers can share them. */
export function plant(seed, h, lean, { head, collar, squash = 1, sc = 1, leafy = [], turn = 0 }) {
  const r = rng(seed), st = stem(0, 0, lean, -h, r.in(-0.1, 0.1) + lean / 900), [x, y, a] = st.at(-1);
  let s = '';
  leafy.forEach((f, i) => { s += put(f, r.in(-3, 3), 0, (i % 2 ? 1 : -1) * r.in(14, 46), r.in(0.8, 1.05) * Math.min(1, h / 75)); });
  s += tapered(st, 2.8 * sc, 2 * sc, 'stem');
  const [rx, ry, ra] = st[9];
  s += put(collar, rx, ry, ra, sc);
  return s + `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(a * 0.6 + turn)}) scale(${sc} ${+(sc * squash).toFixed(3)})">${head}</g>`;
}

// ---------- leaves on twigs ----------
/** A pointed leaf from 0,0 upward, dark and light halves, with veins. */
export function leaf(seed, len, w, [a, b] = ['leaf', 'leaf-light'], veins = 5) {
  const r = rng(seed), k = r.in(-0.1, 0.1) * len;
  const L = [[-w * 0.62, -len * 0.22], [-w + k * 0.4, -len * 0.48], [-w * 0.62 + k * 0.8, -len * 0.76]], R = [[w * 0.62 + k * 0.8, -len * 0.76], [w + k * 0.4, -len * 0.48], [w * 0.62, -len * 0.22]];
  const tip = [k * 1.3, -len], mid = [[0, 0], [k * 0.35, -len * 0.5], [k * 0.75, -len * 0.76], tip];
  let s = fill(through([[0, 0], ...L, tip, ...R], true), a) + fill(through([[0, 0], ...L, tip, ...mid.slice(1, 3).reverse()], true), b);
  for (let i = 1; i <= veins; i++) {
    const t = 0.14 + (i / (veins + 1)) * 0.72, spread = Math.sin(t * Math.PI) * w * 0.8, x = k * t * 0.8;
    s += line(`M${n(x)} ${n(-len * t)}Q${n(x - spread * 0.5)} ${n(-len * (t + 0.05))} ${n(x - spread)} ${n(-len * (t + 0.13))}M${n(x)} ${n(-len * t)}Q${n(x + spread * 0.5)} ${n(-len * (t + 0.05))} ${n(x + spread)} ${n(-len * (t + 0.13))}`, 'leaf-deep', 0.4, 0.55);
  }
  return s + line(through(mid), 'leaf-deep', 0.8, 0.9);
}

// ---------- pomegranate ----------
export function pomegranate(seed) { // about 56 across, crown at the top
  const r = rng(seed), R = 27, cy = -29;
  let s = '', freckles = '';
  for (const [a, l] of [[-30, 13], [30, 13], [-12, 16], [13, 16], [0, 15]]) s += put(fill(through([[-4, 2], [-3.6, -l * 0.55], [0, -l], [3.6, -l * 0.55], [4, 2]], true), a % 2 ? 'bloom-deep' : 'bloom'), 0, cy - R + 3, a);
  const round = Array.from({ length: 14 }, (_, i) => { const a = i * (360 / 14), [x, y] = polar(a, R * (a > 150 && a < 210 ? 0.97 : 1) * r.in(0.985, 1.015)); return [x, cy + y]; });
  s += fill(through(round, true), 'bloom');
  s += fill(through([[8, cy - 25], [20, cy - 16], [26, cy], [20, cy + 17], [4, cy + 26], [-9, cy + 24], [8, cy + 17], [16, cy + 2], [14, cy - 14]], true), 'bloom-deep', 0.75);
  s += fill(through([[-20, cy - 6], [-15, cy - 17], [-6, cy - 21], [-11, cy - 12], [-15, cy - 1]], true), 'bloom-light', 0.8);
  // the opening where the skin has split over its seeds
  const split = [[-9, cy - 4], [-4, cy - 15], [6, cy - 14], [11, cy - 3], [9, cy + 9], [1, cy + 16], [-7, cy + 9]];
  s += fill(through(split, true), 'heart-pale') + line(through(split, true), 'bloom-shade', 0.9);
  for (let i = 0; i < 19; i++) {
    const d = 11.4 * Math.sqrt((i + 0.4) / 19), [x, y] = polar(i * 137.5, d), a = i * 137.5;
    s += `<g transform="translate(${n(1 + x * 0.8)} ${n(cy + y)}) rotate(${n(a % 360)})"><ellipse rx="1.9" ry="2.7" class="f-bloom-deep"/><ellipse cx="-.5" cy="-.8" rx=".6" ry="1" class="f-bloom-light"/></g>`;
  }
  for (let i = 0; i < 26; i++) { const [x, y] = polar(r.in(95, 330), r.in(15, 25)); freckles += `M${n(x)} ${n(cy + y)}h.01`; }
  return s + line(freckles, 'bloom-shade', 1, 0.6);
}
export function pomegranateFlower(seed) {
  const r = rng(seed);
  let s = '';
  for (const a of [-46, 44, -18, 20]) s += `<g transform="translate(0 -9) rotate(${a})">${petal(r, 20, 10, { back: Math.abs(a) > 30 })}</g>`;
  for (let i = 0; i < 9; i++) { const [x, y] = polar(-32 + i * 8, r.in(12, 17)); s += line(`M0 -10L${n(x)} ${n(y - 9)}`, 'gold', 0.5) + dot(x, y - 9, 0.9, 'gold'); }
  s += fill(through([[-2, 0], [-6, -6], [-7.5, -13], [-3.6, -11], [0, -15], [3.6, -11], [7.5, -13], [6, -6], [2, 0]], true), 'bloom-deep') + line('M-2.4 -2Q-4.6 -6 -4.4 -10M2.4 -2Q4.6 -6 4.4 -10', 'bloom-shade', 0.5);
  return s;
}

// ---------- almond blossom ----------
export function almond(seed) { // facing you, about 40 across
  const r = rng(seed), start = r.in(0, 70);
  let s = '';
  for (let i = 0; i < 5; i++) {
    const L = r.in(18, 20.5), w = 9.6, e = through([[0, 0], [-w * 0.62, -L * 0.32], [-w, -L * 0.68], [-w * 0.55, -L * 0.97], [0, -L * 0.88], [w * 0.55, -L * 0.98], [w, -L * 0.66], [w * 0.62, -L * 0.3]], true);
    let p = fill(e, i % 2 ? 'blush' : 'blush-light') + fill(through([[0, 0], [-w * 0.36, -L * 0.34], [0, -L * 0.52], [w * 0.36, -L * 0.34]], true), 'bloom-light', 0.75);
    for (const t of [-0.6, -0.2, 0.25, 0.62]) p += line(`M${n(t * 2)} ${n(-L * 0.3)}Q${n(t * w * 0.7)} ${n(-L * 0.6)} ${n(t * w * 0.95)} ${n(-L * 0.82)}`, 'blush-deep', 0.45, 0.8);
    s += `<g transform="rotate(${n(start + i * 72)})">${p}</g>`;
  }
  for (let i = 0; i < 18; i++) { const [x, y] = polar(i * 20 + r.in(-5, 5), r.in(6, 10)); s += line(`M0 0L${n(x)} ${n(y)}`, 'bloom-deep', 0.4) + dot(x, y, 0.85, 'gold'); }
  return s + dot(0, 0, 2, 'bloom-deep');
}
export const almondBud = (seed) => { const r = rng(seed); return put(petal(r, 12, 5), 0, 0) + [-26, 24].map((a) => put(blade(r, 7, 2, 'bloom-shade'), 0, 0, a)).join(''); };

// ---------- olive, wheat, grape ----------
export const olive = (seed) => { const r = rng(seed); return line('M0 0L0 -5', 'stem', 0.9) + `<g transform="translate(0 -11.5) rotate(${n(r.in(-10, 10))})"><ellipse rx="4.6" ry="6.8" class="f-olive"/><path d="M1.4 -6.2C4.6 -4 5 2.6 1.6 6.4C3.4 2 3.2 -2.6 1.4 -6.2Z" class="f-olive-deep"/><ellipse cx="-1.7" cy="-2.2" rx=".9" ry="2" class="f-leaf-light"/></g>`; };
export function wheat(seed, h = 92) { // stands on 0,0
  const r = rng(seed), st = stem(0, 0, r.in(-10, 12), -h, r.in(-0.12, 0.12), 20);
  let s = put(leaf(seed + 1, h * 0.42, 3, ['leaf', 'leaf-light'], 0), ...st[6].slice(0, 2), st[6][2] + 26) + tapered(st, 1.7, 1, 'gold-deep');
  for (let i = 11; i <= 20; i++) {
    const [x, y, a] = st[i];
    for (const side of [-1, 1]) {
      const g = fill('M0 0C-3.4 -2.4 -3.2 -7 0 -10.4C3.2 -7 3.4 -2.4 0 0Z', side < 0 ? 'gold' : 'gold-light') + line('M0 -1.4L0 -8.6', 'gold-deep', 0.5) + line(`M0 -10L${side * 2} ${n(-r.in(21, 27))}`, 'gold', 0.45);
      s += put(g, x, y, a + side * 25, 0.94);
    }
  }
  const [x, y, a] = st[20];
  return s + put(fill('M0 0C-3 -2.4 -2.8 -7 0 -11C2.8 -7 3 -2.4 0 0Z', 'gold'), x, y, a);
}
export function grapes(seed) { // hangs down from 0,0
  const r = rng(seed);
  let s = line('M0 0Q1.5 4 0 9', 'stem', 1.6);
  [[4, 10], [5, 17], [4, 24], [3, 31], [2, 38], [1, 45]].forEach(([c, y], row) => { for (let i = 0; i < c; i++) { const x = (i - (c - 1) / 2) * 7.4 + r.in(-0.8, 0.8), yy = y + r.in(-1, 1); s += dot(x, yy, 4.5, row % 2 ^ i % 2 ? 'grape' : 'grape-deep') + `<path d="M${n(x - 2.7)} ${n(yy - 0.6)}A3 3 0 0 1 ${n(x - 0.2)} ${n(yy - 2.9)}" class="s-blush" stroke-width=".9" opacity=".7"/>`; } });
  return s;
}
export function vineLeaf(seed) { // round, five shallow lobes with a toothed edge; stalk at 0,0, pointing up, about 46 across
  const r = rng(seed), lobes = [[-122, 19], [-60, 24], [0, 27], [60, 24], [122, 19]], c = [0, -11];
  const reach = (a) => Math.max(15.5, ...lobes.map(([b, l]) => l * (1 - (Math.abs(a - b) / 62) ** 2 * 0.42)));
  let d = 'M0 -1';
  for (let a = -156; a <= 156; a += 13) { // each tooth rises slowly and drops back
    const [mx, my] = polar(a - 7, reach(a - 7) * 0.93), [x, y] = polar(a, reach(a) * r.in(1.02, 1.1)), [bx, by] = polar(a + 3, reach(a + 3) * 0.92);
    d += `Q${n(c[0] + mx)} ${n(c[1] + my)} ${n(c[0] + x)} ${n(c[1] + y)}L${n(c[0] + bx)} ${n(c[1] + by)}`;
  }
  let s = fill(d + 'Z', 'leaf'), ribs = '', twigs = '';
  for (const [a, l] of lobes) {
    const [x, y] = polar(a, l * 0.92), [hx, hy] = polar(a - 15, l * 0.7), [gx, gy] = polar(a - 13, l * 0.34);
    s += fill(`M0 -5Q${n(c[0] + gx)} ${n(c[1] + gy)} ${n(c[0] + hx)} ${n(c[1] + hy)}Q${n(c[0] + x * 0.95)} ${n(c[1] + y * 0.95)} ${n(c[0] + x)} ${n(c[1] + y)}Z`, 'leaf-light', 0.6);
    ribs += `M0 -4L${n(c[0] + x)} ${n(c[1] + y)}`;
    for (const t of [0.42, 0.68]) for (const sd of [-1, 1]) { const [bx, by] = polar(a + sd * 42, l * 0.3 * (1.2 - t * 0.6)); twigs += `M${n(c[0] + x * t)} ${n(c[1] + y * t)}l${n(bx)} ${n(by)}`; }
  }
  return s + line(ribs, 'leaf-deep', 0.8, 0.9) + line(twigs, 'leaf-deep', 0.45, 0.7);
}
export { tapered, line, fill, dot, polar, ruff, blade };

/** Joins neighbouring strokes that look the same into one path, which browsers draw much faster. */
export const lighter = (s) => {
  const re = /<path d="([^"]+)" (class="s-[^"]+" stroke-width="[^"]+"(?: opacity="[^"]+")?)\/><path d="([^"]+)" \2\/>/g;
  for (let was = ''; was !== s;) { was = s; s = s.replace(re, '<path d="$1$3" $2/>'); }
  return s;
};
