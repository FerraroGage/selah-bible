// End-to-end smoke test. Run against `npm run preview`: node tests/smoke.mjs [baseUrl]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const base = process.argv[2] ?? 'http://localhost:4173/';
const b = await pw.chromium.launch();
const p = await (await b.newContext({ ...pw.devices['iPhone 15'] })).newPage();
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
let failed = 0;
const step = async (name, fn) => { try { await fn(); console.log('✓', name); } catch (e) { failed++; console.log('✗', name, '—', e.message.split('\n')[0]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };

await p.goto(base + '#/today');
await step('verse of the day renders', async () => {
  await p.waitForFunction(() => document.querySelector('.votd blockquote')?.textContent.trim().length > 10);
});
await step('open John 3, highlight and save verse 16', async () => {
  await p.goto(base + '#/read/JHN/3');
  await p.click('[data-key="JHN.3.16"]');
  await p.click('button[aria-label="Highlight gold"]');
  await p.click('.verse-panel button:has-text("Save")');
  expect(await p.$('[data-key="JHN.3.16"].hl-gold'), 'highlight class missing');
});
await step('write a note', async () => {
  await p.click('[data-key="JHN.3.17"]');
  await p.click('.verse-panel button:has-text("Note")');
  await p.fill('textarea', 'Not to condemn.');
  await p.click('button:has-text("Save note")');
  await p.click('.verse-panel button:has-text("Done")');
});
await step('saved list shows the verse and the note', async () => {
  await p.goto(base + '#/saved');
  await p.waitForSelector('text=John 3:16');
  await p.click('button:has-text("Notes")');
  await p.waitForSelector('text=Not to condemn.');
});
await step('search jumps to a typed reference', async () => {
  await p.goto(base + '#/read');
  await p.fill('input[type=search]', 'ps 23');
  await p.click('text=Go to Psalms 23');
  await p.waitForSelector('[data-key="PSA.23.1"]');
});
await step('full-text search finds verses', async () => {
  await p.goto(base + '#/read/PSA/23');
  await p.locator('input[type=search]').pressSequentially('still waters', { delay: 60 });
  await p.waitForSelector('.hit mark');
  expect(await p.inputValue('input[type=search]') === 'still waters', 'typing was interrupted');
});
await step('a result opens the verse, and back returns to the results', async () => {
  await p.click('.hit');
  await p.waitForSelector('.reader-top');
  expect(await p.inputValue('input[type=search]') === '', 'search box not cleared');
  await p.goBack();
  await p.waitForSelector('.hit mark');
  await p.click('button[aria-label="Clear search"]');
  await p.waitForSelector('[data-key^="PSA.23"]');
});
await step('old search and comfort links still work', async () => {
  await p.goto(base + '#/search?q=shepherd');
  await p.waitForSelector('.hit mark');
  await p.goto(base + '#/feel/afraid');
  await p.waitForSelector('.trait-list');
});
await step('switch translation to KJV', async () => {
  await p.goto(base + '#/read/GEN/1');
  await p.click('.tr-btn');
  await p.click('button:has-text("King James Version")');
  await p.waitForFunction(() => document.querySelector('[data-key="GEN.1.2"]')?.textContent.includes('without form'));
});
await step('Douay-Rheims psalms fall back with a note', async () => {
  await p.click('.tr-btn'); await p.click('button:has-text("Douay-Rheims")');
  await p.goto(base + '#/stories/shepherd');
  await p.waitForSelector('.fallback-note');
  await p.goto(base + '#/read/GEN/1'); await p.click('.tr-btn'); await p.click('button:has-text("Berean Standard Bible")');
});
await step('stories: people, parables, random', async () => {
  await p.goto(base + '#/stories');
  await p.click('button:has-text("Parables")');
  await p.waitForSelector('text=The Prodigal Son');
  await p.click('button:has-text("People")');
  await p.click('a:has-text("Ruth")');
  await p.waitForSelector('text=Where You Go, I Will Go');
  await p.goto(base + '#/stories');
  await p.click('button:has-text("Surprise me")');
  await p.waitForSelector('.story-hero .h1');
});
await step('a trait shows who showed it, the verse, and opens the story', async () => {
  await p.goto(base + '#/traits');
  await p.click('.tabbar a:has-text("Traits")');
  await p.click('.trait-list a:has-text("Strength")');
  await p.waitForSelector('text=David found strength in the LORD');
  await p.click('.moment >> nth=0 >> text=Read the story');
  await p.waitForSelector('text=David Finds Strength in God');
});
await step('listen reads verse by verse and highlights the current verse', async () => {
  // Headless browsers have no voices; stand in a fake engine that "speaks" each utterance for 600 ms.
  await p.addInitScript(() => {
    const line = [];
    const next = () => { const u = line[0]; fake.speaking = !!u; if (!u) return; u.onstart?.(); u.timer = setTimeout(() => { line.shift(); u.onend?.(); next(); }, 600); };
    const fake = { speaking: false, pending: false, getVoices: () => [{ name: 'Test Premium', lang: 'en-US', localService: true, voiceURI: 'test' }],
      speak(u) { line.push(u); if (line.length === 1) next(); }, cancel() { clearTimeout(line[0]?.timer); line.length = 0; fake.speaking = false; }, onvoiceschanged: null };
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } }; // the real one refuses a made-up voice
    Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  });
  await p.goto(base + '#/read/PSA/23');
  await p.reload();
  await p.click('button[aria-label="Listen to this chapter"]');
  await p.waitForSelector('.player', { timeout: 3000 });
  await p.waitForSelector('.v.speaking[data-key="PSA.23.3"]', { timeout: 3000 });
  await p.click('button[aria-label="Listening options"]');
  await p.click('.sheet .chip:has-text("1.25×")');
  await p.click('.sheet button[aria-label="Close"]');
  await p.waitForSelector('.player:has-text("1.25×")');
  await p.click('button[aria-label="Stop"]');
});
await step('pin a verse and see it on Today', async () => {
  await p.goto(base + '#/read/ISA/40');
  await p.click('[data-key="ISA.40.31"]');
  await p.click('.verse-panel button:has-text("Pin")');
  await p.goto(base + '#/today');
  await p.waitForSelector('text=Isaiah 40:31');
});
await step('settings shows install steps, this device first', async () => {
  await p.goto(base + '#/settings');
  const first = p.locator('section', { hasText: 'Install Selah' }).locator('.row').first();
  expect((await first.textContent()).startsWith('iPhone or iPad'), 'wrong device first');
});
console.log(errors.length ? 'page errors:\n' + errors.join('\n') : 'no page errors');
await b.close();
process.exit(failed || errors.length ? 1 : 0);
