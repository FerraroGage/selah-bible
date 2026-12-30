// Puts the plants together into the pictures Selah shows. Each part is stored once and reused.
import { writeFileSync } from 'node:fs';
import * as P from './plants.mjs';
const { put, stem, tapered, rng, through, line } = P;

const all = {
  an1: P.anemone(3), an2: P.anemone(8), side1: P.anemoneSide(4), side2: P.anemoneSide(9), bud: P.bud(5), fern1: P.feather(6), fern2: P.feather(14, 42),
  pom: P.pomegranate(2), pomflower: P.pomegranateFlower(3), leaf1: P.leaf(3, 34, 5.6), leaf2: P.leaf(8, 30, 4.4), olea: P.leaf(5, 26, 3.1, ['leaf', 'sage'], 0), olive: P.olive(3),
  al1: P.almond(4), al2: P.almond(9), albud: P.almondBud(5), wheat1: P.wheat(4), wheat2: P.wheat(7, 82), grapes: P.grapes(3), vine: P.vineLeaf(3), ruff: P.ruff(7),
};
export const PARTS = Object.fromEntries(Object.entries(all).map(([k, s]) => [k, P.lighter(s)]));
const u = (id) => `<use href="#p-${id}"/>`;
const grown = (seed, h, lean, o) => P.plant(seed, h, lean, { collar: u('ruff'), ...o });
const at = (id, x, y, rot, sc, flip) => put(u(id), x, y, rot, sc, flip);

/** A field of anemones and wheat growing up from the bottom edge. */
function field(seed, W, H = 170) {
  const r = rng(seed);
  let back = '', mid = '', front = '';
  for (let x = -5; x < W; x += r.in(9, 17)) { const h = r.in(26, 74); back += P.fill(through([[x, H], [x + r.in(-7, 7), H - h * 0.5], [x + r.in(-16, 16), H - h], [x + 2.4, H - h * 0.45], [x + 3.4, H]], true), r() > 0.5 ? 'sage' : 'leaf-light', 0.8); }
  for (let x = 14; x < W; x += r.in(44, 74)) back += at(r() > 0.5 ? 'wheat1' : 'wheat2', x, H + 6, r.in(-9, 9), r.in(0.95, 1.25));
  const heads = [['an1', 0.9], ['side1', 0.95], ['an2', 0.86], ['bud', 1], ['an2', 0.92], ['side2', 0.95], ['an1', 0.84], ['bud', 1], ['side1', 0.9]];
  let i = 4;
  for (let x = Math.min(16, W / 14); x < W; x += r.in(33, 47)) {
    const [id, squash] = heads[i++ % heads.length], tall = i % 3 === 0, big = id.startsWith('an');
    const s = put(grown(40 + i, tall ? r.in(92, 112) : r.in(44, 74), r.in(-15, 15), { head: u(id), squash, sc: +(big ? r.in(0.5, 0.68) : id === 'bud' ? r.in(0.62, 0.74) : r.in(0.5, 0.6)).toFixed(2), leafy: [u('fern1'), u('fern2')] }), x, H + 3);
    if (tall) mid += s; else front += s;
  }
  for (let x = 4; x < W; x += r.in(20, 32)) front += at(r() > 0.5 ? 'fern1' : 'fern2', x, H + 9, r.in(-28, 28), r.in(0.55, 0.85));
  return { w: W, h: H, s: back + mid + front };
}

/** A twig from (x0,y0) to (x1,y1) with things growing on it. `grow` gets each point along it and says what to draw. */
function twig(x0, y0, x1, y1, bend, wide, colour, grow, steps = 14) {
  const st = stem(x0, y0, x1, y1, bend, steps);
  let under = '', over = '';
  st.forEach((p, i) => { const g = grow(i, p); if (!g) return; if (Array.isArray(g)) { under += g[0]; over += g[1]; } else under += g; });
  return under + tapered(st, wide, wide * 0.45, colour) + over;
}
const pair = (id, [x, y, a], open, sc) => at(id, x, y, a - open, sc) + at(id, x, y, a + open, sc, -1);

// Sprigs lie on their side: they start at the right edge (150,62) and reach left. The other side of a chapter number is the mirror image.
const SPRIGS = {
  anemone: () => at('fern2', 146, 66, -96, 1.15) + at('fern1', 118, 66, -62, 0.95) + at('fern1', 120, 66, -118, 0.85) + at('fern2', 70, 62, -70, 0.8)
    + tapered(stem(148, 66, 20, 46, -0.1), 2.2, 1.4, 'stem') + put(grown(62, 30, 2, { head: u('bud'), sc: 0.66 }), 112, 64, -8)
    + at('fern2', 44, 54, -128, 0.62) + put(u('side1'), 22, 48, -58, 0.52) + at('an1', 72, 52, 0, 0.72) + at('an2', 128, 64, 0, 0.36),
  pomegranate: () => twig(150, 58, 26, 40, -0.12, 3.4, 'bark', (i, p) => i > 1 && i % 2 === 0 ? pair(i % 4 ? 'leaf1' : 'leaf2', p, 48, 0.8) : i === 13 ? pair('leaf2', p, 20, 0.8) : '')
    + at('pom', 74, 30, 172, 0.86) + at('pomflower', 34, 44, -70, 1.05) + at('pomflower', 118, 44, 10, 0.72) + at('leaf1', 82, 34, -40, 0.8),
  almond: () => twig(150, 66, 16, 34, 0.1, 3.8, 'bark', (i, p) => i === 13 ? ['', at('albud', p[0], p[1], p[2], 1)] : i === 4 || i === 9 ? at('leaf2', p[0], p[1], p[2] + 46, 0.62) + at('leaf2', p[0], p[1], p[2] + 18, 0.5) : '')
    + twig(108, 58, 84, 18, -0.1, 2, 'bark', (i, p) => (i === 8 ? ['', at('albud', p[0], p[1], p[2], 0.95)] : ''), 8) + at('al1', 98, 52, 0, 1) + at('al2', 62, 34, 20, 1.08) + at('al1', 34, 50, 60, 0.86) + at('albud', 76, 48, 150, 0.95) + at('al2', 130, 60, 0, 0.72),
  wheat: () => at('wheat1', 142, 72, -62, 1.15) + at('wheat2', 140, 72, -82, 1.1) + at('wheat1', 142, 72, -42, 0.92) + at('fern1', 136, 72, -96, 0.9)
    + put(grown(71, 52, 4, { head: u('an2'), squash: 0.9, sc: 0.5, leafy: [u('fern2')] }), 132, 74, -36) + put(grown(72, 40, 0, { head: u('bud'), sc: 0.55 }), 128, 74, -92),
  olive: () => twig(150, 62, 14, 32, 0.08, 3, 'bark', (i, p) => { const under = i > 0 && i < 14 ? pair('olea', p, 46 - i, 0.95) : i === 14 ? at('olea', p[0], p[1], p[2], 0.9) : ''; return [under, [3, 6, 8, 11].includes(i) ? at('olive', p[0], p[1], i % 2 ? 196 : 160, 0.9) : '']; })
    + put(grown(81, 26, 0, { head: u('an1'), squash: 0.94, sc: 0.44 }), 120, 66, -30) + at('fern2', 126, 66, -10, 0.55),
  vine: () => twig(150, 40, 12, 38, 0.13, 3.2, 'bark', (i, p) => (i === 3 || i === 12 ? at('vine', p[0], p[1], p[2] + (i === 3 ? 58 : -8), i === 3 ? 0.95 : 0.72) : i === 8 ? at('vine', p[0], p[1], p[2] + 74, 0.82) : ''))
    + at('grapes', 82, 32, 4, 0.92) + line('M44 30C38 20 48 14 50 21C52 27 44 27 45 22', 'stem', 1.1) + line('M118 30C126 18 134 26 128 30C123 33 121 27 125 26', 'stem', 1.1),
};

/** A small flower lying between two leaves, for the end of a chapter. */
const tailpiece = () => ({ w: 180, h: 54, s: [1, -1].map((f) => put(at('fern1', 0, 0, 82, 0.95) + at('fern2', 0, 0, 104, 0.7) + at('fern2', 0, 0, 58, 0.7) + tapered(stem(10, 2, 70, -4, 0.14), 1.6, 1, 'stem') + at('bud', 70, -4, 78, 0.5), 90, 27, 0, 1, f)).join('') + at('an2', 90, 27, 0, 0.52) });

/** A long vine of leaves and small flowers that runs under a page's title. It is cut at both ends to fit the screen,
 * and the flowers are spaced from the middle so that neither a phone nor a desktop cuts one in half. */
function garland() {
  const W = 720, H = 48, r = rng(77), y = (x) => H / 2 + Math.sin(x / 38) * 6;
  let back = '', front = '';
  const vine = []; for (let x = -10; x <= W + 10; x += 10) vine.push([x, y(x)]);
  for (let x = 6, i = 0; x < W; x += 15, i++) back += at(['leaf2', 'olea', 'leaf1'][i % 3], x, y(x), 90 + (i % 2 ? 1 : -1) * r.in(38, 58), r.in(0.55, 0.72));
  for (let x = 0, i = 2; x <= W; x += 60, i++) front += [at('an1', x, y(x), 0, 0.36), at('bud', x, y(x), i % 4 === 1 ? 24 : 156, 0.52), at('an2', x, y(x), 0, 0.31), at('albud', x, y(x), 20, 0.9) + at('al1', x + 13, y(x + 13), 0, 0.5)][i % 4];
  return { w: W, h: H, s: back + line(through(vine), 'stem', 1.5) + front };
}

/** Single flowers and fruits, 48 by 48, to stand beside a line of text. */
const MARKS = [
  put(grown(11, 26, 3, { head: u('an1'), squash: 0.94, sc: 0.42, leafy: [u('fern1'), u('fern2')] }), 24, 47),
  at('wheat1', 21, 50, -6, 0.5) + at('wheat2', 27, 50, 14, 0.46) + at('wheat1', 22, 50, -26, 0.4),
  at('olea', 24, 47, -34, 0.9) + at('olea', 24, 47, 34, 0.9) + at('olea', 24, 38, -22, 0.95) + at('olea', 24, 38, 24, 0.95) + at('olea', 24, 30, 2, 0.95) + line('M24 48L24 28', 'bark', 1.4) + at('olive', 19, 34, 190, 0.8) + at('olive', 30, 38, 165, 0.8),
  at('leaf1', 24, 9, -78, 0.6) + at('leaf1', 24, 9, 70, 0.6) + at('pom', 24, 46, 0, 0.78),
  at('leaf2', 14, 34, -70, 0.5) + at('leaf2', 34, 18, 60, 0.45) + at('al1', 21, 28, 0, 0.98) + at('al2', 36, 14, 0, 0.52),
  at('vine', 24, 18, 20, 0.62) + at('grapes', 24, 8, 0, 0.8) + at('vine', 20, 14, -64, 0.5),
  put(grown(12, 30, -3, { head: u('side1'), sc: 0.5, leafy: [u('fern2'), u('fern1')] }), 25, 47),
  at('leaf1', 24, 46, -44, 0.72) + at('leaf1', 24, 46, 44, 0.72) + line('M24 47L24 32', 'bark', 1.8) + at('pomflower', 24, 34, 0, 0.98),
];

export const PICTURES = { meadow: field(21, 900), border: field(5, 232), garland: garland(), tailpiece: tailpiece(), ...Object.fromEntries(MARKS.map((s, i) => [`mark${i}`, { w: 48, h: 48, s }])), ...Object.fromEntries(Object.entries(SPRIGS).map(([k, f]) => [k, { w: 150, h: 96, s: f() }])) };

// Run this file to write what the app reads: node scripts/art/pictures.mjs
if (process.argv[1]?.endsWith('pictures.mjs')) {
  const tidy = (x) => x.replaceAll('class="f-', 'class="pf-').replaceAll('class="s-', 'class="ps-').replace(/(\D)0\.(\d)/g, '$1.$2');
  const parts = Object.entries(PARTS).map(([k, s]) => `<g id="p-${k}">${tidy(s)}</g>`).join('');
  writeFileSync(new URL('../../src/art/pictures.json', import.meta.url), JSON.stringify({ parts, pictures: Object.fromEntries(Object.entries(PICTURES).map(([k, p]) => [k, { ...p, s: tidy(P.lighter(p.s)) }])) }));
}
