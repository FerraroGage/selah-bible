// Tests for navigation, plans and customization. Run against `npm run preview`: node tests/app.mjs [baseUrl]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const base = process.argv[2] ?? 'http://localhost:4173/';
const b = await pw.chromium.launch();
const errors = [];
let failed = 0;
const expect = (c, m) => { if (!c) throw new Error(m); };
const fresh = async (hash = '') => {
  const ctx = await b.newContext({ ...pw.devices['iPhone 15'] });
  const p = await ctx.newPage();
  p.setDefaultTimeout(6000);
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + hash);
  await p.waitForSelector('.page');
  return p;
};
const tab = (p, name) => p.click(`.tabbar a:has-text("${name}")`);
const hash = (p) => p.evaluate(() => location.hash);
const y = (p) => p.evaluate(() => scrollY);
const swipe = async (p, from, to) => {
  const c = await p.context().newCDPSession(p);
  const at = (x) => [{ x, y: 400 }];
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(from) });
  for (let i = 1; i <= 6; i++) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(from + ((to - from) * i) / 6) });
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
};

const steps = {
  'going back returns to the same place in a list': async () => {
    const p = await fresh('#/stories');
    await p.waitForSelector('.story-row');
    await p.evaluate(() => scrollTo(0, 3000)); await p.waitForTimeout(150);
    // fonts arriving late can shift the page a little, so compare with where it really was
    const was = await p.evaluate(() => { const at = scrollY; [...document.querySelectorAll('.story-row')].find((e) => e.getBoundingClientRect().top > 100).click(); return at; });
    expect(was > 2500, 'list did not scroll');
    await p.waitForSelector('.story-hero'); await p.waitForTimeout(150);
    expect((await y(p)) < 5, 'story did not open at the top');
    await p.click('button[aria-label="Back"]');
    await p.waitForFunction((at) => Math.abs(scrollY - at) < 5, was);
  },
  'tabs remember where you were, and a second tap goes to the start': async () => {
    const p = await fresh('#/traits');
    await p.click('.trait-list a:has-text("Courage")');
    await p.waitForFunction(() => document.querySelectorAll('.moment .scripture').length === 7);
    await p.evaluate(() => scrollTo(0, 700)); await p.waitForTimeout(150);
    await tab(p, 'Stories'); await p.waitForSelector('text=Surprise me');
    await tab(p, 'Traits');
    await p.waitForFunction(() => location.hash === '#/traits/courage' && Math.abs(scrollY - 700) < 5);
    await tab(p, 'Traits'); await p.waitForFunction(() => scrollY < 5);
    await tab(p, 'Traits'); await p.waitForSelector('.trait-list');
  },
  'the back button closes a sheet without leaving the page': async () => {
    const p = await fresh('#/read/JHN/3');
    await p.click('.ref-btn'); await p.waitForSelector('.sheet');
    await p.goBack(); await p.waitForSelector('.sheet', { state: 'detached' });
    expect((await hash(p)) === '#/read/JHN/3', 'left the page');
    await p.click('.ref-btn'); await p.click('.sheet button[aria-label="Close"]');
    await p.waitForSelector('.sheet', { state: 'detached' });
    expect(!(await p.evaluate(() => history.state?.sheet)), 'closed sheet left a history entry');
  },
  'choosing a chapter in a sheet, then back, returns to the first chapter': async () => {
    const p = await fresh('#/read/JHN/3');
    await p.click('.ref-btn'); await p.click('.book-list button:has-text("Romans")'); await p.click('.chapter-grid button:has-text("8")');
    await p.waitForSelector('[data-key="ROM.8.1"]');
    await p.goBack(); await p.waitForSelector('[data-key="JHN.3.1"]');
    await p.waitForTimeout(200);
    expect(!(await p.evaluate(() => history.state?.sheet)), 'stuck on the placeholder');
    await p.click('.ref-btn'); await p.waitForSelector('.chip:has-text("Romans 8")');
  },
  'dragging a sheet down closes it': async () => {
    const p = await fresh('#/read/JHN/3');
    await p.click('button[aria-label="Text settings"]'); await p.waitForTimeout(350);
    const r = await p.locator('.sheet .grabber').boundingBox();
    await p.mouse.move(r.x + 10, r.y + 2); await p.mouse.down(); await p.mouse.move(r.x + 10, r.y + 160, { steps: 5 }); await p.mouse.up();
    await p.waitForSelector('.sheet', { state: 'detached' });
  },
  'swiping turns the chapter': async () => {
    const p = await fresh('#/read/JHN/3');
    await p.waitForSelector('[data-key="JHN.3.1"]');
    await swipe(p, 320, 90); await p.waitForSelector('[data-key="JHN.4.1"]');
    await swipe(p, 90, 320); await p.waitForSelector('[data-key="JHN.3.1"]');
  },
  'bars hide while reading down and return on the way up': async () => {
    const p = await fresh('#/read/PSA/119');
    await p.waitForSelector('[data-key="PSA.119.1"]');
    for (const t of [200, 500, 900]) { await p.evaluate((v) => scrollTo(0, v), t); await p.waitForTimeout(80); }
    await p.waitForSelector('html[data-bars="hidden"]');
    await p.evaluate(() => scrollTo(0, 700));
    await p.waitForSelector('html:not([data-bars])');
  },
  'a plan starts, counts chapters marked in the reader, and moves to the next day': async () => {
    const p = await fresh('#/plans');
    await p.click('a:has-text("The Gospel of John")'); await p.click('button:has-text("Start this plan")');
    await p.waitForSelector('h2:has-text("Day 1")');
    await p.click('.section a:has-text("John 1")'); await p.click('button:has-text("Mark as read")');
    await p.waitForSelector('.toast:has-text("Day 1 of The Gospel of John done")');
    await p.goto(base + '#/today'); await p.waitForSelector('.tile:has-text("Day 2 of 21")');
    await p.reload(); await p.waitForSelector('.tile:has-text("Day 2 of 21")');
  },
  'a plan can be made for any book, removed, and brought back': async () => {
    const p = await fresh('#/plans');
    await p.click('button:has-text("Make your own")'); await p.selectOption('#pb', 'ROM'); await p.click('.sheet button:has-text("2")');
    await p.waitForSelector('text=That takes 8 days'); await p.click('button:has-text("Start plan")');
    await p.waitForSelector('h2:has-text("Day 1")'); await p.waitForSelector('a:has-text("Romans 2")');
    await p.click('button:has-text("Remove this plan")'); await p.click('.toast button:has-text("Undo")');
    await p.waitForSelector('button:has-text("Remove this plan")');
  },
  'every plan covers its chapters exactly once': async () => {
    const p = await fresh('#/plans/year');
    await p.waitForSelector('text=Day 365'); await p.waitForSelector('text=/Revelation.*22/');
    expect((await p.locator('.section .rows > li').count()) === 365, 'wrong number of days');
  },
  'settings change the look and survive a reload': async () => {
    const p = await fresh('#/settings');
    await p.click('button[aria-label="Black"]'); await p.click('button[aria-label="Forest"]'); await p.click('.chip:has-text("Garamond")');
    await p.fill('#nm', 'Sam');
    await p.click('button[aria-label="Larger text"]'); await p.waitForTimeout(300);
    await p.goto(base + '#/today'); await p.reload();
    await p.waitForSelector('h1:has-text(", Sam")');
    const s = await p.evaluate(() => { const c = getComputedStyle(document.documentElement); return [document.body && getComputedStyle(document.body).backgroundColor, c.getPropertyValue('--accent').trim(), c.getPropertyValue('--text-size').trim()]; });
    expect(s.join() === 'rgb(0, 0, 0),#8dbb9b,20px', s.join());
    await p.goto(base + '#/read/JHN/1'); await p.waitForSelector('.scripture.f-garamond');
  },
  'the tab bar and opening screen can be changed': async () => {
    const p = await fresh('#/settings');
    await p.uncheck('input[aria-label="Traits in the tab bar"]'); await p.check('input[aria-label="Plans in the tab bar"]');
    await p.waitForSelector('.tabbar a:has-text("Plans")');
    expect(!(await p.$('.tabbar a:has-text("Traits")')), 'Traits still in the bar');
    await p.click('[aria-label="Open the app on"] button:has-text("Bible")'); await p.waitForTimeout(300);
    await p.goto('about:blank'); await p.goto(base); await p.waitForSelector('.reader-top');
    await tab(p, 'Today'); await p.click('.mobile-more a[aria-label="Traits"]'); await p.waitForSelector('.trait-list');
  },
  'removing a saved verse can be undone, and a backup restores everything': async () => {
    const p = await fresh('#/read/JHN/3');
    await p.click('[data-key="JHN.3.16"]'); await p.click('.verse-panel button:has-text("Save")');
    await p.goto(base + '#/plans/john'); await p.click('button:has-text("Start this plan")');
    await tab(p, 'Saved'); await p.waitForSelector('.hit:has-text("John 3:16")');
    await p.click('button[aria-label="Remove"]'); await p.waitForSelector('text=No saved verses yet');
    await p.click('.toast button:has-text("Undo")'); await p.waitForSelector('.hit:has-text("John 3:16")');
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('button:has-text("Export backup")')]);
    const q = await fresh('#/saved');
    await q.setInputFiles('input[type=file]', await d.path()); await q.waitForSelector('.hit:has-text("John 3:16")');
    await q.goto(base + '#/plans'); await q.waitForSelector('text=Day 1 of 21');
  },
  'a verse becomes a picture': async () => {
    const p = await fresh('#/read/JHN/3');
    await p.click('[data-key="JHN.3.16"]'); await p.click('.verse-panel button:has-text("Picture")');
    await p.waitForFunction(() => document.querySelector('.card-preview')?.width === 1080);
    await p.evaluate(() => { navigator.canShare = undefined; });
    const [d] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), p.click('button:has-text("Share or save")')]);
    expect(d.suggestedFilename() === 'John-3-16-BSB.png', d.suggestedFilename());
  },
  'the action panel never covers the verse you tapped': async () => {
    const p = await fresh('#/read/JHN/3');
    await p.setViewportSize({ width: 320, height: 640 });
    await p.click('[data-key="JHN.3.2"] .vn');
    await p.waitForFunction(() => document.querySelector('.v.sel').getBoundingClientRect().bottom <= document.querySelector('.verse-panel').getBoundingClientRect().top);
  },
  'data from the old version still loads': async () => {
    const p = await fresh('#/today');
    await p.evaluate(() => localStorage.setItem('selah:v1', JSON.stringify({ translation: 'KJV', theme: 'night', font: 'source', marks: { 'JHN.3.16': { key: 'JHN.3.16', at: 1, saved: true } },
      widgets: [{ id: 'votd', on: true }, { id: 'feelings', on: false }], voice: null })));
    await p.reload(); await p.waitForSelector('.votd');
    await p.waitForSelector('.tile:has-text("Reading plan")');
    await tab(p, 'Saved'); await p.waitForSelector('.hit:has-text("John 3:16")');
  },
};
await Promise.all(Object.entries(steps).map(async ([name, fn], i) => {
  await new Promise((r) => setTimeout(r, Math.floor(i / 4) * 2500)); // four at a time keeps timings honest
  try { await fn(); console.log('✓', name); } catch (e) { failed++; console.log('✗', name, '—', e.message.split('\n')[0]); }
}));
console.log(errors.length ? 'page errors:\n' + [...new Set(errors)].join('\n') : 'no page errors');
await b.close();
process.exit(failed || errors.length ? 1 : 0);
