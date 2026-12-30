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
  ['library', '#/library', {}, async (p) => { await p.click('.tr-row:has(.code:text-is("LEB")) button >> nth=0'); await p.locator('.tr-row:has(.code:text-is("JPS"))').scrollIntoViewIfNeeded(); }],
  ['library-top', '#/library', {}],
  ['compare', '#/read/JHN/3', { translation: 'SVD' }, async (p) => { await p.click('[data-key="JHN.3.16"]'); await p.click('.verse-panel button:has-text("Compare")'); await p.waitForTimeout(1500); }],
  ['compare-english', '#/read/JHN/3', {}, async (p) => { await p.click('[data-key="JHN.3.16"]'); await p.click('.verse-panel button:has-text("Compare")'); await p.waitForTimeout(1500); }],
  ...['BSB', 'EBR', 'CUVS', 'HULB', 'SVD', 'SYN', 'VIE'].map((tr) => [`psalm-${tr}`, '#/read/PSA/23', { translation: tr }]),
  ['search-arabic', '#/read/JHN/3?q=' + encodeURIComponent('أحب الله'), { translation: 'SVD' }, async (p) => p.waitForSelector('.hit mark')],
  ['search-chinese', '#/read/JHN/3?q=' + encodeURIComponent('神爱'), { translation: 'CUVS' }, async (p) => p.waitForSelector('.hit mark')],
  ['picture-arabic', '#/read/PSA/23', { translation: 'SVD' }, async (p) => { await p.click('[data-key="PSA.23.1"]'); await p.click('.verse-panel button:has-text("Picture")'); await p.waitForTimeout(900); }],
  ['picture-chinese', '#/read/JHN/3', { translation: 'CUVS' }, async (p) => { await p.click('[data-key="JHN.3.16"]'); await p.click('.verse-panel button:has-text("Picture")'); await p.waitForTimeout(900); }],
  ['settings-voice', '#/settings', {}, async (p) => { await p.locator('#voice').scrollIntoViewIfNeeded().catch(() => {}); }],
  ['today-arabic', '#/today', { translation: 'SVD' }],
  ['no-new-testament', '#/read/JHN/3', { translation: 'JPS' }],
];
let bad = 0;
for (const device of ['Pixel 7', 'iPhone SE']) {
  for (const [name, hash, s, act] of shots) {
    const p = await (await b.newContext({ ...pw.devices[device] })).newPage();
    await p.addInitScript((x) => localStorage.setItem('selah:v1', x), state(s));
    await p.goto(base + hash); await p.waitForSelector('.page'); await p.waitForTimeout(700);
    try { await act?.(p); } catch (e) { bad++; console.log('✗', device, name, e.message.split('\n')[0]); }
    await p.screenshot({ path: `${out}/${device.replace(' ', '-')}-${name}.png`, scale: 'css' });
    await p.context().close();
  }
}
await b.close();
process.exit(bad ? 1 : 0);
