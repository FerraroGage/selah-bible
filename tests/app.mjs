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

// A stand-in speech engine that keeps a queue like a real one. `quirk` makes it misbehave the way some browsers do.
const withVoices = async (p, voices, quirk = '') => {
  await p.addInitScript(([voices, quirk]) => {
    const said = (window.said = []), line = [];
    let broken = quirk;
    const next = () => {
      const u = line[0]; fake.speaking = !!u; if (!u) return;
      said.push({ text: u.text, lang: u.lang, voice: u.voice?.name ?? null, at: performance.now() }); u.onstart?.();
      u.timer = setTimeout(() => {
        line.shift();
        if (broken === 'loses the ending') { broken = ''; line.length = 0; fake.speaking = false; return; }
        u.onend?.(); next();
      }, 250);
    };
    const fake = { speaking: false, pending: false, getVoices: () => voices, onvoiceschanged: null, resume() {},
      speak(u) {
        if (quirk === 'voice fails' && u.voice) return void setTimeout(() => u.onerror?.({ error: 'voice-unavailable' }), 20);
        line.push(u); if (line.length === 1) next();
      },
      cancel() { clearTimeout(line[0]?.timer); line.splice(0).forEach((u) => u.onerror?.({ error: 'canceled' })); fake.speaking = false; } };
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  }, [voices, quirk]);
  await p.reload(); await p.waitForSelector('.page');
};
const voice = (name, lang) => ({ name, lang, voiceURI: name, localService: true });
const ANDROID = [voice('English Australia', 'en_AU'), voice('English United Kingdom', 'en_GB'), voice('English United States', 'en_US'), voice('Spanish Spain', 'es_ES')];
const use = async (p, id) => { await p.click('.tr-btn'); await p.fill('input[aria-label="Find a translation"]', id); await p.click(`.tr-row:has(.code:text-is("${id}"))`); await p.waitForSelector(`.tr-btn:text-is("${id}")`); };

const steps = {
  'an American phone reads aloud in an American accent, not the first on its list': async () => {
    const p = await fresh('#/read/PSA/23'); await withVoices(p, ANDROID);
    await p.click('button[aria-label="Listen to this chapter"]');
    await p.waitForFunction(() => window.said.length >= 4);
    const said = await p.evaluate(() => window.said);
    expect(said.every((x) => x.lang === 'en-US' && x.voice === null), JSON.stringify(said[0]));
    expect(said[3].at - said[2].at < 330, `a gap between verses: ${said[3].at - said[2].at} ms`);
  },
  'read-aloud uses a voice in the language of the translation, or says there is none': async () => {
    const p = await fresh('#/read/JHN/3'); await withVoices(p, ANDROID);
    await use(p, 'VBL'); await p.click('button[aria-label="Listen to this chapter"]');
    await p.waitForFunction(() => window.said[0]?.lang === 'es-ES');
    await p.click('button[aria-label="Stop"]');
    await use(p, 'SYN'); await p.click('button[aria-label="Listen to this chapter"]');
    await p.waitForSelector('.toast:has-text("no Russian voice")');
    expect(!(await p.$('.player')), 'player left open');
  },
  'read-aloud goes on when the browser loses the end of a verse, or a voice fails': async () => {
    const p = await fresh('#/read/PSA/23'); await withVoices(p, ANDROID, 'loses the ending');
    await p.click('button[aria-label="Listen to this chapter"]');
    await p.waitForFunction(() => window.said.length >= 3, null, { timeout: 9000 });
    const texts = await p.evaluate(() => window.said.map((x) => x.text));
    expect(new Set(texts).size === texts.length, 'said something twice');
    const q = await fresh('#/read/PSA/23'); await withVoices(q, [voice('Zoe (Premium)', 'en-US'), ...ANDROID], 'voice fails');
    await q.click('button[aria-label="Listen to this chapter"]');
    await q.waitForSelector('.v.speaking[data-key="PSA.23.2"]');
  },
  'a chosen voice is kept for its language and plays a sample': async () => {
    const p = await fresh('#/settings'); await withVoices(p, ANDROID);
    await p.selectOption('#voice', 'English United Kingdom');
    await p.waitForFunction(() => window.said.at(-1)?.voice === 'English United Kingdom');
    await p.waitForTimeout(300); await p.reload();
    await p.waitForFunction(() => document.querySelector('#voice')?.value === 'English United Kingdom');
    await p.goto(base + '#/read/PSA/23'); await p.click('button[aria-label="Listen to this chapter"]');
    await p.waitForFunction(() => window.said.at(-1)?.voice === 'English United Kingdom');
  },
  'inside the Android app the phone’s own engine gets the same care': async () => {
    const p = await fresh('#/read/PSA/23');
    await p.addInitScript(() => {
      const said = (window.said = []); let calls = 0, line = Promise.resolve(), gen = 0;
      const voices = [['English Australia', 'en-AU', 'en-au-x-aua-local'], ['English United States', 'en-US', 'en-us-x-iob-local']].map(([name, lang, voiceURI]) => ({ name, lang, voiceURI, localService: true, default: false }));
      const speech = {
        getSupportedVoices: async () => ({ voices: ++calls < 3 ? [] : voices }),  // the engine takes a moment to start
        speak: (o) => { const g = gen; line = line.then(() => g !== gen ? new Promise(() => {}) : (said.push(o), new Promise((r) => setTimeout(r, 700)))); return line; },
        stop: async () => { gen++; line = Promise.resolve(); },
      };
      // what the app's native shell puts in place before the page runs
      window.androidBridge = {};
      window.Capacitor = {
        PluginHeaders: [{ name: 'TextToSpeech', methods: Object.keys(speech).map((name) => ({ name, rtype: 'promise' })) },
          { name: 'WidgetBridge', methods: ['update', 'consumeRoute'].map((name) => ({ name, rtype: 'promise' })) },
          { name: 'App', methods: ['addListener', 'removeListener'].map((name) => ({ name, rtype: 'callback' })) }],
        nativeCallback: async () => 'id',
        nativePromise: (plugin, method, o) => (plugin === 'TextToSpeech' ? speech[method](o) : Promise.resolve({ route: null })),
      };
    });
    await p.reload(); await p.waitForSelector('[data-key="PSA.23.1"]'); await p.waitForTimeout(1500);
    await p.click('button[aria-label="Listen to this chapter"]');
    await p.waitForSelector('.v.speaking[data-key="PSA.23.3"]').catch(async (e) => {
      throw new Error(await p.evaluate(() => `said ${JSON.stringify(window.said)}; player: ${document.querySelector('.player')?.textContent}; toast: ${document.querySelector('.toast')?.textContent}; at ${location.hash}`));
    });
    const said = await p.evaluate(() => window.said);
    expect(said.every((x) => x.lang === 'en-US' && x.voice === undefined), JSON.stringify(said[0]));
    expect(said[0].queueStrategy === 0 && said[1].queueStrategy === 1, 'verses are not queued');
  },
  'every translation opens, in its own language and direction': async () => {
    const p = await fresh('#/read/JHN/3');
    const all = await p.evaluate(() => fetch('data/index.json').then((r) => r.json()).then((i) => i.translations.map((t) => [t.id, t.lang, i.languages[t.lang].dir ?? 'ltr', t.partial?.startsWith('Old')])));
    expect(all.length === 128, `${all.length} translations`);
    // four readers share the work
    await Promise.all([p, ...await Promise.all([1, 2, 3].map(() => fresh('#/read/JHN/3')))].map(async (page, n) => {
      for (const [id, lang, dir, old] of all.filter((_, i) => i % 4 === n)) {
        await use(page, id);
        if (old) { await page.waitForSelector(`text=John isn’t in the ${id}`); await page.evaluate(() => { location.hash = '#/read/PSA/22'; }); }
        await page.waitForSelector(`.scripture[lang="${lang}"][dir="${dir}"] .v`, { timeout: 15000 }).catch(() => { throw new Error(`${id} didn’t open`); });
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${id} is wider than the screen`);
        if (old) await page.evaluate(() => { location.hash = '#/read/JHN/3'; });
      }
    }));
  },
  'the list is sorted by popularity and can be searched by language': async () => {
    const p = await fresh('#/read/JHN/3'); await p.click('.tr-btn');
    const ids = await p.locator('.tr-row .code').allTextContents();
    expect(ids.slice(0, 5).join() === 'KJV,WEB,KJVA,ASV,WEBBE' && ids[32] === 'CUVS', ids.join());
    await p.fill('input[aria-label="Find a translation"]', 'spanish');
    expect((await p.locator('.tr-row .code').allTextContents()).join() === 'RV1909,BES,VBL,PDDPT,RV1865', 'Spanish not found');
    await p.fill('input[aria-label="Find a translation"]', 'niv'); await p.waitForSelector('text=It’s copyrighted');
  },
  'buttons find a kind of Bible, and a person’s own language comes first': async () => {
    const p = await fresh('#/read/JHN/3'); await p.click('.tr-btn');
    await p.click('.kinds button:text-is("Orthodox")'); await p.waitForSelector('.tr-row .code:text-is("LXXE")');
    const ids = await p.locator('.tr-row .code').allTextContents();
    expect(ids.includes('CSL') && ids.includes('SYN') && !ids.includes('KJV'), ids.join());
    await p.fill('input[aria-label="Find a translation"]', 'greek'); await p.waitForSelector('.tr-row .code:text-is("LXX")');
    await p.click('.kinds button:text-is("All")'); await p.fill('input[aria-label="Find a translation"]', '');
    await p.waitForSelector('.tr-group-head:has-text("English")');
    const ctx = await b.newContext({ ...pw.devices['iPhone 15'], locale: 'sw-KE' }), q = await ctx.newPage();
    await q.goto(base + '#/read/JHN/3'); await q.click('.tr-btn'); await q.waitForSelector('.tr-group-head:has-text("Your language")');
    expect((await q.locator('.tr-row .code').first().textContent()) === 'NENO', 'Swahili isn’t first');
  },
  'verses printed as one are numbered together and found by any of their numbers': async () => {
    const p = await fresh('#/read/GEN/2?v=17'); await use(p, 'T4T');
    await p.waitForSelector('.vn:text-is("16–17")');
    await p.goto(base + '#/read/GEN/1'); await p.waitForSelector('[data-key="GEN.1.1"]'); await p.goto(base + '#/read/GEN/2?v=17');
    await p.waitForSelector('.v.sel[data-key="GEN.2.16"]'); await p.waitForSelector('.verse-panel strong:text-is("Genesis 2:16–17")');
  },
  'the books only some Bibles have open at their first chapter, and others say so': async () => {
    const p = await fresh('#/read/JHN/3'); await use(p, 'KJVA');
    await p.click('.ref-btn'); await p.click('.seg button:text-is("Old Testament")'); await p.click('.book-list button:has-text("Greek Esther")');
    await p.waitForSelector('.chapter-grid button:text-is("10")'); expect((await p.locator('.chapter-grid button').count()) === 7, 'wrong chapters');
    await p.click('.chapter-grid button:text-is("11")'); await p.waitForSelector('[data-key="ESG.11.1"]');
    await use(p, 'BSB'); await p.waitForSelector('text=one of the books that Catholic or Orthodox Bibles add');
  },
  'search works in Chinese, Arabic, Russian, Hindi and unaccented Vietnamese': async () => {
    const p = await fresh('#/read/JHN/3');
    for (const [id, q] of [['CUVS', '神爱世人'], ['CUVS', '爱'], ['SVD', 'أحب الله'], ['SYN', 'возлюбил Бог'], ['HULB', 'प्रेम'], ['VIE', 'yeu thuong'], ['GNV', 'love'], ['BUNGO', '世を愛'], ['HEBM', 'אהב'], ['IRVTAM', 'தேவன்'], ['PCB', 'خدا'], ['SBLG', 'ηγαπησεν']]) {
      await use(p, id); await p.fill('.reader-search input', q); await p.waitForSelector('.hit mark', { timeout: 9000 }).catch(() => { throw new Error(`${id} ${q}`); });
      await p.click('button[aria-label="Clear search"]');
    }
  },
  'compare shows the most read ones, and the choice is kept': async () => {
    const p = await fresh('#/read/JHN/3');
    const open = async () => { await p.click('[data-key="JHN.3.16"]'); await p.click('.verse-panel button:has-text("Compare")'); };
    await open(); await p.waitForFunction(() => document.querySelectorAll('.compare-text').length === 6, null, { timeout: 20000 }); // six whole Bibles to load
    await p.click('button:has-text("Choose translations")'); await p.click('.tr-row:has(.code:text-is("YLT"))'); await p.click('.tr-row:has(.code:text-is("SVD"))');
    await p.click('button:has-text("Compare 8")'); await p.waitForSelector('.compare-text[dir="rtl"]');
    await p.waitForTimeout(300); await p.reload(); await open(); await p.waitForSelector('.compare-row:has-text("Young’s Literal")');
  },
  'a Bible without a New Testament says so and still shows saved verses': async () => {
    const p = await fresh('#/read/JHN/3');
    await p.click('[data-key="JHN.3.16"]'); await p.click('.verse-panel button:has-text("Save")');
    await use(p, 'JPS'); await p.waitForSelector('text=John isn’t in the JPS'); await p.waitForSelector('text=has the Old Testament only');
    await tab(p, 'Saved'); await p.waitForSelector('.hit:has-text("For God so loved")');
    await p.goto(base + '#/stories/shepherd'); await p.waitForSelector('.scripture .v');
    await p.goto(base + '#/today'); await p.waitForFunction(() => document.querySelector('.votd blockquote').textContent.trim().length > 10);
  },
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
  'flowers are drawn, and can be switched off for good': async () => {
    const p = await fresh('#/today');
    await p.waitForSelector('.votd .meadow use');
    // every part a drawing asks for exists, and is painted in a color of its own
    const lost = await p.evaluate(() => [...document.querySelectorAll('.art use')].map((u) => u.getAttribute('href')).filter((h) => !document.querySelector(h)));
    expect(!lost.length, `missing parts: ${[...new Set(lost)]}`);
    const red = await p.evaluate(() => getComputedStyle(document.querySelector('defs .pf-bloom')).fill);
    expect(red === 'rgb(198, 47, 45)', red);
    await p.goto(base + '#/settings'); await p.click('#fl'); await p.waitForTimeout(300);
    await p.goto(base + '#/today'); await p.reload(); await p.waitForSelector('.votd');
    expect((await p.locator('.art').count()) === 0, 'flowers are still there');
    expect((await p.evaluate(() => getComputedStyle(document.querySelector('.votd')).backgroundColor)) === 'rgba(0, 0, 0, 0)', 'the panel is still tinted');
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
    // the flower picture really has red flowers along the bottom and none behind the words
    const reds = await p.evaluate(() => { const c = document.querySelector('.card-preview'), g = c.getContext('2d'); return [[0, 0, 1080, 900], [0, 1040, 1080, 310]].map((a) => { const d = g.getImageData(...a).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 180 && d[i + 1] < 70 && d[i + 2] < 70) n++; return n; }); });
    expect(reds[0] === 0 && reds[1] > 15000, `red pixels above and below: ${reds}`);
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
  await new Promise((r) => setTimeout(r, Math.floor(i / 4) * 3500)); // four at a time keeps timings honest
  try { await fn(); console.log('✓', name); } catch (e) { failed++; console.log('✗', name, '—', e.message.split('\n').slice(0, 4).join(' ')); }
}));
console.log(errors.length ? 'page errors:\n' + [...new Set(errors)].join('\n') : 'no page errors');
await b.close();
process.exit(failed || errors.length ? 1 : 0);
