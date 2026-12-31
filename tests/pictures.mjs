// Takes pictures of the main screens on an Android-size and an iPhone-size screen, to look over by eye.
// Run against `npm run preview`: node tests/pictures.mjs [folder] [baseUrl]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const [out = 'pictures', base = 'http://localhost:4173/'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const b = await pw.chromium.launch();
const state = (o) => JSON.stringify({ translation: 'BSB', ...o });
const shots = [
  ['picker', '#/read/JHN/3', {}, async (p) => { await p.click('.tr-btn'); await p.waitForTimeout(500); }],
  ['picker-spanish', '#/read/JHN/3', {}, async (p) => { await p.click('.tr-btn'); await p.fill('input[aria-label="Find a translation"]', 'spanish'); await p.waitForTimeout(500); }],
  ['picker-other', '#/read/JHN/3', {}, async (p) => { await p.click('.tr-btn'); await p.locator('.tr-row').nth(26).scrollIntoViewIfNeeded(); await p.waitForTimeout(500); }],
  ['picker-kinds', '#/read/JHN/3', {}, async (p) => { await p.click('.tr-btn'); await p.click('.kinds button:text-is("Catholic")'); await p.waitForTimeout(500); }],
  ['picker-old', '#/read/JHN/3', {}, async (p) => { await p.click('.tr-btn'); await p.locator('.tr-row').last().scrollIntoViewIfNeeded(); await p.waitForTimeout(500); }],
  ['library', {}, async (p) => { await p.click('.tr-row:has(.code:text-is("LEB")) button >> nth=0'); await p.locator('.tr-row:has(.code:text-is("JPS"))').scrollIntoViewIfNeeded(); }],
  ['library-top', '#/library', {}],
  ['compare', '#/read/JHN/3', { translation: 'SVD' }, async (p) => { await p.click('[data-key="JHN.3.16"]'); await p.click('.verse-panel button:has-text("Compare")'); await p.waitForTimeout(1500); }],
  ['compare-english', '#/read/JHN/3', {}, async (p) => { await p.click('[data-key="JHN.3.16"]'); await p.click('.verse-panel button:has-text("Compare")'); await p.waitForTimeout(1500); }],
  ...['BSB', 'EBR', 'CUVS', 'HULB', 'SVD', 'SYN', 'VIE', 'T4T', 'IRVTAM', 'JUDSON', 'WLC', 'KSS', 'LXX'].map((tr) => [`psalm-${tr}`, '#/read/PSA/23', { translation: tr }]),
  ['search-arabic', '#/read/JHN/3?q=' + encodeURIComponent('أحب الله'), { translation: 'SVD' }, async (p) => p.waitForSelector('.hit mark')],
  ['search-chinese', '#/read/JHN/3?q=' + encodeURIComponent('神爱'), { translation: 'CUVS' }, async (p) => p.waitForSelector('.hit mark')],
  ['picture-arabic', '#/read/PSA/23', { translation: 'SVD' }, async (p) => { await p.click('[data-key="PSA.23.1"]'); await p.click('.verse-panel button:has-text("Picture")'); await p.waitForTimeout(900); }],
  ['picture-chinese', '#/read/JHN/3', { translation: 'CUVS' }, async (p) => { await p.click('[data-key="JHN.3.16"]'); await p.click('.verse-panel button:has-text("Picture")'); await p.waitForTimeout(900); }],
  ['settings-voice', '#/settings', {}, async (p) => { await p.locator('#voice').scrollIntoViewIfNeeded().catch(() => {}); }],
  ['today', '#/today', {}, async (p) => p.waitForSelector('.votd .meadow use')],
  ['today-end', '#/today', { readDays: [new Date().toISOString().slice(0, 10)], widgets: ['continue', 'traits', 'story', 'streak'].map((id) => ({ id, on: true })) }],
  ['today-night', '#/today', { theme: 'night' }],
  ['today-plain', '#/today', { flowers: false }],
  ...['GEN/1', 'JOS/1', 'PSA/119', 'ISA/53', 'JHN/3', 'ACT/2', 'ROM/8', 'REV/21'].map((c) => [`chapter-${c.replace('/', '-')}`, `#/read/${c}`, {}]),
  ['chapter-black', '#/read/PSA/119', { theme: 'black' }],
  ['stories', '#/stories', {}], ['stories-sepia', '#/stories', { theme: 'sepia' }], ['story', '#/stories/' + 'creation', {}],
  ['traits', '#/traits', {}], ['plans', '#/plans', {}], ['saved-empty', '#/saved', {}], ['settings', '#/settings', {}],
  ['picture-flowers', '#/read/JHN/3', {}, async (p) => { await p.click('[data-key="JHN.3.16"]'); await p.click('.verse-panel button:has-text("Picture")'); await p.waitForTimeout(1500); }],
  ['today-arabic', '#/today', { translation: 'SVD' }],
  ['no-new-testament', '#/read/JHN/3', { translation: 'JPS' }],
];
let bad = 0;
await Promise.all(['Pixel 7', 'iPhone SE', 'Desktop Chrome'].map(async (device) => {
  for (const [name, hash, s, act] of shots) {
    const p = await (await b.newContext({ ...pw.devices[device] })).newPage();
    await p.addInitScript((x) => localStorage.setItem('selah:v1', x), state(s));
    await p.goto(base + hash); await p.waitForSelector('.page');
    // words and drawings arrive after the page itself; a page that never gets them is reported below
    await p.waitForFunction(() => !document.querySelector('.spinner') && (document.documentElement.dataset.flowers === 'off' || document.querySelector('.art *, .hit')), null, { timeout: 20000 }).catch(() => {});
    await p.waitForTimeout(500);
    try { await act?.(p); } catch (e) { bad++; console.log('✗', device, name, e.message.split('\n')[0]); }
    // words that run out of their box, off the screen, or over each other
    const wrong = await p.evaluate(() => {
      const out = [], seen = (e) => e.checkVisibility() && e.getClientRects().length;
      const say = (e, why) => out.push(`${why}: ${e.className || e.tagName} “${e.textContent.trim().slice(0, 40)}”`);
      if (document.documentElement.scrollWidth > innerWidth) out.push('the page is wider than the screen');
      for (const e of document.querySelectorAll('.code, .t, .s, .chip, .btn, .tr-btn, .ref-btn, .hint, .compare-text, .txt, .h1, .h2, .eyebrow, select')) {
        if (!seen(e)) continue;
        const r = e.getBoundingClientRect();
        if (r.left < -1 || r.right > innerWidth + 1) say(e, 'off the screen');
        else if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') say(e, 'cut off');
      }
      for (const row of document.querySelectorAll('.tr-row')) {
        const a = row.querySelector('.code'), b = row.querySelector('.grow');
        if (!a || !b || !seen(a)) continue;
        const range = document.createRange(); range.selectNodeContents(a);
        if (range.getBoundingClientRect().right + 4 > b.getBoundingClientRect().left) say(a, 'touches the name');
      }
      // drawings: there, a sensible size, and never on top of words
      const plain = document.documentElement.dataset.flowers === 'off', arts = [...document.querySelectorAll('.art')].filter(seen);
      if (plain ? arts.length : !arts.length && !document.querySelector('.hit')) out.push(plain ? 'flowers are off but still drawn' : 'no flowers');
      for (const a of arts) {
        const r = a.getBoundingClientRect(), name = a.dataset.art;
        if (!a.childElementCount) out.push(`${name} is empty`);
        if (r.width < 30 || r.height < 30) out.push(`${name} is only ${Math.round(r.width)}×${Math.round(r.height)}`);
        const near = a.closest('.panel, .row, .with-art, article, .sidebar, .empty, .tile');
        for (const t of near?.querySelectorAll('.t, .s, .r, .h1, .h2, .big, p, blockquote, cite, .btn, .chapter-num, .eyebrow, .running-head, a:not(.row):not(.with-art)') ?? []) {
          if (!seen(t) || t.contains(a)) continue;
          const range = document.createRange(); range.selectNodeContents(t);
          for (const q of range.getClientRects()) if (q.width && q.left < r.right - 2 && q.right > r.left + 2 && q.top < r.bottom - 2 && q.bottom > r.top + 2) { say(t, `under ${name}`); break; }
        }
      }
      return out;
    });
    for (const w of wrong) { bad++; console.log('✗', device, name, w); }
    if (name.startsWith('psalm-')) {
      const f = await p.evaluate(() => { const e = document.querySelector('.scripture .v'); if (!e) return 'has no words'; const l = document.querySelector('.scripture .line') ?? e, c = getComputedStyle(e); return `${c.fontSize}/${c.lineHeight} ${c.direction} starts at ${Math.round(c.direction === 'rtl' ? innerWidth - l.getBoundingClientRect().right : l.getBoundingClientRect().left)}px from its edge`; });
      if (f === 'has no words') bad++;
      console.log(f === 'has no words' ? '✗' : ' ', device, name, f);
    }
    await p.screenshot({ path: `${out}/${device.replace(' ', '-')}-${name}.png`, scale: 'css' });
    await p.context().close();
  }
}));
await b.close();
process.exit(bad ? 1 : 0);
