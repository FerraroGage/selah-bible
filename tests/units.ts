// Checks search and speech on the real texts, without a browser. Run: node tests/units.ts
import fs from 'node:fs';
import { matcher, pieces, writingOf, type Mode } from '../src/lib/search.ts';
import { autoVoice, breaths, modernLetters, rank, speakable, speechTag, type RawVoice } from '../src/lib/speech.ts';

let failed = 0;
const is = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed++;
  console.log(ok ? '✓' : '✗', name, ok ? '' : `— got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`);
};

// ---------- search: the words must find the verse in each language, however they are typed ----------
const index = JSON.parse(fs.readFileSync('public/data/index.json', 'utf8'));
const FIND: [string, string, string, Mode?][] = [ // translation, typed, verse
  ['KJV', 'only begotten son', 'JHN 3:16'], ['WEB', 'green pastures', 'PSA 23:2'], ['ASV', 'loved the world', 'JHN 3:16', 'phrase'], ['BSB', 'quiet waters', 'PSA 23:2'],
  ['WMB', 'yeshua wept', 'JHN 11:35'], ['RV', 'jesus wept', 'JHN 11:35'], ['DRC', 'jesus wept', 'JHN 11:35'], ['BBE', 'jesus weeping', 'JHN 11:35'], ['FBV', 'god loved the world', 'JHN 3:16'],
  ['GNV', 'loved the world', 'JHN 3:16'], ['GNV', 'jesus loved martha', 'JHN 11:5'], ['LSV', 'word was god', 'JHN 1:1'], ['ULB', 'the word was with god', 'JHN 1:1'], ['DBY', 'jesus wept', 'JHN 11:35'],
  ['YLT', 'god did so love', 'JHN 3:16'], ['WBT', 'jesus wept', 'JHN 11:35'], ['JPS', 'lord is my shepherd', 'PSA 23:1'], ['LEB', 'word was god', 'JHN 1:1'], ['NHEB', 'jesus wept', 'JHN 11:35'],
  ['CPDV', 'jesus wept', 'JHN 11:35'], ['EBR', 'jesus wept', 'JHN 11:35'],
  ['CUVS', '神爱世人', 'JHN 3:16'], ['CUVS', '太初有道', 'JHN 1:1'], ['CUV', '神愛世人', 'JHN 3:16'], ['HULB', 'परमेश्वर जगत प्रेम', 'JHN 3:16'],
  ['RV1909', 'jehova es mi pastor', 'PSA 23:1'], ['VBL', 'Jesús lloró', 'JHN 11:35'], ['VBL', 'jesus lloro', 'JHN 11:35'], ['SVD', 'بكى يسوع', 'JHN 11:35'], ['SVD', 'الرب راعي', 'PSA 23:1'],
  ['LSG', 'jesus pleura', 'JHN 11:35'], ['LSG', "l'eternel est mon berger", 'PSA 23:1'], ['BLIVRE', 'jesus chorou', 'JHN 11:35'], ['SYN', 'иисус прослезился', 'JHN 11:35'], ['LUT', 'jesu gingen die augen uber', 'JHN 11:35'],
  ['VIE', 'Đức Chúa Jêsus khóc', 'JHN 11:35'], ['VIE', 'duc chua jesus khoc', 'JHN 11:35'], ['ADB', 'tumangis si jesus', 'JHN 11:35'], ['RIV', 'gesu pianse', 'JHN 11:35'], ['BG', 'zaplakal jezus', 'JHN 11:35'],
  ['SV', 'jezus weende', 'JHN 11:35'], ['VULG', 'lacrimatus est iesus', 'JHN 11:35'],
  ['WYC', 'jhesus wepte', 'JHN 11:35'], ['TNT', 'loveth the worlde', 'JHN 3:16'], ['KJVA', 'souls of the righteous', 'WIS 3:1'], ['LXXE', 'tends me shepherd', 'PSA 22:1'],
  ['BUNGO', '世を愛し', 'JHN 3:16'], ['JUDSON', 'ဘုရားသခင်', 'JHN 3:16'], ['HEBM', 'אהב אלהים', 'JHN 3:16'], ['WLC', 'בראשית ברא', 'GEN 1:1'], ['SBLG', 'ηγαπησεν ο θεος', 'JHN 3:16'], ['VAMVAS', 'ηγάπησεν τον κόσμον', 'JHN 3:16'],
  ['LXX', 'εν αρχη εποιησεν', 'GEN 1:1'], ['PESH', 'ܐܠܗܐ ܠܥܠܡܐ', 'JHN 3:16'], ['CSL', 'возлюби бог мир', 'JHN 3:16'], ['PCB', 'خدا جهان', 'JHN 3:16'], ['UCV', 'خدا نے دنیا', 'JHN 3:16'], ['KSS', 'جیهانی خۆشویست', 'JHN 3:16'],
  ['IRVTAM', 'நித்தியஜீவனை', 'JHN 3:16'], ['IRVBEN', 'ঈশ্বর জগতকে', 'JHN 3:16'], ['YCB', 'olorun fe araye', 'JHN 3:16'], ['OAL', 'mawu lɔ xexea', 'JHN 3:16'], ['ISLNT', 'elskadi gud heiminn', 'JHN 3:16'], ['KULISH', 'полюбив бог', 'JHN 3:16'],
  ['KAROLI', 'szerette isten', 'JHN 3:16'], ['BKR', 'buh miloval svet', 'JHN 3:16'], ['VCB', 'yeu thuong nhan loai', 'JHN 3:16'],
];
const tested = new Set<string>();
for (const [id, q, ref, mode = 'all'] of FIND) {
  tested.add(id);
  const t = index.translations.find((x: { id: string }) => x.id === id);
  const data = JSON.parse(fs.readFileSync(`public/data/${id}.json`, 'utf8'));
  const [b, c, v] = ref.split(/[ :]/);
  const text = data[b].c[+c - 1][+v - 1].replace(/_/g, '').replace(/\n/g, ' ');
  const w = writingOf(id, t.lang);
  const hit = matcher(q, mode, w)?.(text) ?? false;
  const shown = pieces(text, q, mode, w);
  is(`${id}: “${q}” finds ${ref} and is marked`, [hit, shown.some((p) => p.hit), shown.map((p) => p.text).join('') === text.normalize('NFC')], [true, true, true]);
  if (!hit) console.log('   ', text);
}
// The rest, with three words of their own typed the lazy way: no accents, capitals or punctuation.
const lazy = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const unfound: string[] = [];
for (const t of index.translations) {
  if (tested.has(t.id)) continue;
  const data = JSON.parse(fs.readFileSync(`public/data/${t.id}.json`, 'utf8'));
  const w = writingOf(t.id, t.lang);
  for (const [b, c, v] of data.JHN ? [['JHN', 3, 16], ['ROM', 8, 28], ['REV', 22, 13]] : [['GEN', 1, 1], ['PSA', 33, 1]]) {
    const text = data[b].c[c - 1][v - 1].replace(/_/g, '').replace(/\n/g, ' ');
    const words = (w.noSpaces ? [text.replace(/\s/g, '').split(/\p{P}+/u).sort((x, y) => y.length - x.length)[0].slice(0, 4)] : [...new Set(text.split(/[^\p{L}\p{M}\u200c\u200d'’ʼ-]+/u))].filter((x) => [...x].length >= 4).sort((x, y) => y.length - x.length).slice(0, 3)) as string[];
    const q = lazy(words.join(' '));
    if (!q || !matcher(q, 'all', w)?.(text)) unfound.push(`${t.id} ${b} ${c}:${v} “${q}”`);
  }
}
is('every other translation is found by its own words', unfound, []);
const en = writingOf('KJV', 'en');
is('a word is matched from its start', [matcher('art', 'all', en)!('the heart'), matcher('art', 'all', en)!('thou art'), matcher('s', 'all', en)!("God's")], [false, true, false]);
is('typed accents count in Vietnamese', [matcher('Chúa', 'all', writingOf('VIE', 'vi'))!('chưa'), matcher('chua', 'all', writingOf('VIE', 'vi'))!('chưa')], [false, true]);
is('nothing typed finds nothing', matcher('  ', 'all', en), null);

// ---------- voices ----------
const v = (name: string, lang: string, voiceURI = name, localService = true): RawVoice => ({ name, lang, voiceURI, localService });
const chromeAndroid = ['English Australia', 'English India', 'English Nigeria', 'English United Kingdom', 'English United States', 'French France', 'Spanish Spain'].map((n, i) => v(n, ['en_AU', 'en_IN', 'en_NG', 'en_GB', 'en_US', 'fr_FR', 'es_ES'][i]));
is('Chrome on Android: the American voice comes first for an American', rank(chromeAndroid, 'en', speechTag('en', ['en-US']))[0].name, 'English United States');
is('and the British one for someone in Britain', rank(chromeAndroid, 'en', speechTag('en', ['en-GB']))[0].name, 'English United Kingdom');
is('voices that sound alike are left to the phone', autoVoice(rank(chromeAndroid, 'en', 'en-US')), null);
const app = [v('English Australia', 'en-AU', 'en-au-x-aua-local'), v('English United States', 'en-US', 'en-us-x-iob-local'), v('English United States', 'en-US', 'en-us-x-iob-network', false), v('Chinese Hong Kong', 'zh-HK'), v('Chinese China', 'zh-CN')];
is('voices with the same name are numbered', rank(app, 'en', 'en-US').map((x) => x.name), ['English United States 1', 'English United States 2', 'English Australia']);
is('Cantonese doesn’t read Mandarin', rank(app, 'zh-Hans', 'zh-CN').map((x) => x.lang), ['zh-CN']);
const mac = [v('Albert', 'en-US'), v('Eddy (English (US))', 'en-US'), v('Samantha', 'en-US'), v('Daniel', 'en-GB'), v('Zoe (Premium)', 'en-US')];
is('Apple: the premium voice wins, novelty voices come last', [autoVoice(rank(mac, 'en', 'en-US'))?.name, rank(mac, 'en', 'en-US').slice(-2).map((x) => x.name)], ['Zoe (Premium)', ['Albert', 'Eddy (English (US))']]);
is('Samsung names languages with three letters', rank([v('x', 'eng-x-lvariant-F00')], 'en', 'en-US').length, 1);
is('every language says how it should sound', [...new Set(index.translations.map((t: { lang: string }) => t.lang))].filter((l) => !/^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(speechTag(l as string, ['en-US']))), []);
is('Urdu in Hindi letters is read by a Hindi voice', rank([v('Hindi', 'hi-IN'), v('Urdu', 'ur-PK')], 'ur-Deva', speechTag('ur-Deva', ['en-US'])).map((x) => x.name), ['Hindi']);
is('accents follow the device', [speechTag('en', ['de-DE', 'en-AU']), speechTag('es', ['en-US']), speechTag('es', ['es-MX']), speechTag('zh-Hant', ['zh-CN'])], ['en-AU', 'es-ES', 'es-MX', 'zh-TW']);

// ---------- what gets said ----------
is('capitals aren’t spelled out', speakable('The LORD said, “I AM WHO I AM.”'), 'The Lord said, “I am Who I am.”');
is('poetry lines get one pause, not two', speakable('He makes me lie down;\nHe leads me\nbeside quiet waters.'), 'He makes me lie down; He leads me, beside quiet waters.');
is('the Geneva’s letters are read as they sound', modernLetters('God so loued vs, that hee hath giuen Iesus vnto the heauen, and seruants shall haue euerlasting ioy'),
  'God so loved us, that hee hath given Jesus unto the heaven, and servants shall have everlasting joy');
let longest = 0, lost = 0;
for (const id of ['KJV', 'CUVS', 'SVD', 'HULB', 'LSG']) {
  const d = JSON.parse(fs.readFileSync(`public/data/${id}.json`, 'utf8'));
  for (const b of Object.values(d) as { c: string[][] }[]) for (const c of b.c) for (const t of c) {
    const whole = speakable(t), parts = breaths(whole);
    longest = Math.max(longest, ...parts.map((p) => p.length));
    if (parts.join('').replace(/\s/g, '') !== whole.replace(/\s/g, '')) lost++;
  }
}
is('long verses are cut into breaths without losing a word', [longest <= 180, lost], [true, 0]);
process.exit(failed ? 1 : 0);
