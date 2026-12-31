// The parts of read-aloud that only work on text and lists, kept apart from the device so they can be tested on their own.

export interface RawVoice { name: string; lang: string; localService: boolean; voiceURI: string; default?: boolean }
export interface Voice { id: string; name: string; lang: string; quality: number; local: boolean }

/** Speech engines name languages in several ways: "en-US", "en_US", "eng-x-lvariant-f00". */
const THREE: Record<string, string> = { eng: 'en', cmn: 'zh', zho: 'zh', chi: 'zh', hin: 'hi', spa: 'es', ara: 'ar', fra: 'fr', fre: 'fr', por: 'pt', rus: 'ru', deu: 'de', ger: 'de', vie: 'vi', fil: 'tl', tgl: 'tl', ita: 'it', pol: 'pl', nld: 'nl', dut: 'nl', lat: 'la', ben: 'bn', ind: 'id', in: 'id', urd: 'ur', jpn: 'ja', mar: 'mr', tel: 'te', swa: 'sw', tam: 'ta', fas: 'fa', per: 'fa', guj: 'gu', kan: 'kn', mya: 'my', ori: 'or', ukr: 'uk', mal: 'ml', nep: 'ne', pan: 'pa', ron: 'ro', asm: 'as',
  ell: 'el', swe: 'sv', hun: 'hu', ces: 'cs', srp: 'sr', heb: 'he', iw: 'he', dan: 'da', fin: 'fi', nor: 'no', nob: 'no', nb: 'no', slv: 'sl', lav: 'lv', isl: 'is', hrv: 'hr' };
export function tagOf(lang: string) {
  const [a, ...rest] = lang.replace(/_/g, '-').toLowerCase().split('-');
  return { base: THREE[a] ?? a, rest, region: rest.find((x) => /^([a-z]{2}|\d{3})$/.test(x)) };
}

const DEFAULT_REGION: Record<string, string> = { en: 'en-US', 'zh-Hans': 'zh-CN', 'zh-Hant': 'zh-TW', hi: 'hi-IN', es: 'es-ES', ar: 'ar-SA', fr: 'fr-FR', pt: 'pt-BR', ru: 'ru-RU', de: 'de-DE', vi: 'vi-VN', tl: 'fil-PH', it: 'it-IT', pl: 'pl-PL', nl: 'nl-NL', la: 'la',
  bn: 'bn-BD', id: 'id-ID', ur: 'ur-PK', 'ur-Deva': 'hi-IN', ja: 'ja-JP', mr: 'mr-IN', te: 'te-IN', sw: 'sw-KE', ta: 'ta-IN', fa: 'fa-IR', gu: 'gu-IN', kn: 'kn-IN', my: 'my-MM', or: 'or-IN', uk: 'uk-UA', ml: 'ml-IN', ne: 'ne-NP', pa: 'pa-IN', ro: 'ro-RO', as: 'as-IN',
  el: 'el-GR', sv: 'sv-SE', hu: 'hu-HU', cs: 'cs-CZ', sr: 'sr-RS', 'sr-Latn': 'sr-RS', he: 'he-IL', da: 'da-DK', fi: 'fi-FI', no: 'nb-NO', sl: 'sl-SI', lv: 'lv-LV', is: 'is-IS' };
/** Who else can read it. Few devices have a Latin voice, and an Italian one reads it the way the Church does; a modern Hebrew or Greek voice reads the ancient one. */
export const READS_LIKE: Record<string, string> = { la: 'it', hbo: 'he', grc: 'el', cu: 'ru', 'ur-Deva': 'hi', 'sr-Latn': 'hr' };

/** The accent to read a translation's language in: the person's own if their device says so ("en-GB"), otherwise a common one. */
export function speechTag(lang: string, device: readonly string[]) {
  if (!lang.startsWith('zh')) {
    const own = device.find((d) => tagOf(d).base === lang && tagOf(d).region);
    if (own) return own.replace(/_/g, '-');
  }
  return DEFAULT_REGION[lang] ?? lang;
}

/** Higher is better. Premium, enhanced and neural voices sound far more natural than the ones a device starts with. */
export function score(name: string, local: boolean) {
  const n = name.toLowerCase();
  let q = 0;
  if (/premium/.test(n)) q += 60;
  if (/enhanced|neural|natural/.test(n)) q += 45;
  if (/siri/.test(n)) q += 35;
  if (/google/.test(n)) q += 25;
  if (/online/.test(n)) q += 10;
  if (/\b(ava|zoe|evan|nathan|samantha|daniel|serena|allison|tom|aria|jenny|guy|libby|sonia|ryan)\b/.test(n)) q += 8;
  if (/\b(compact|espeak|robot|zarvox|bad news|good news|bells|bubbles|cellos|whisper|jester|organ|superstar|trinoids|wobble|bahh|boing|albert|fred|junior|ralph|kathy|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/.test(n)) q -= 80;
  if (local) q += 2;
  return q;
}

/** The voices that can read a language, best first. Voices with the person's own accent come before others that sound as good. */
export function rank(raw: RawVoice[], lang: string, tag: string): Voice[] {
  const want = tagOf(tag);
  const base = lang === 'ur-Deva' ? 'hi' : lang.split('-')[0];
  const fits = raw.filter((v) => {
    const t = tagOf(v.lang);
    if (t.base !== base) return false;
    if (base !== 'zh') return true;
    if (t.region === 'hk' || t.rest.includes('yue')) return false; // Cantonese reads the same letters but is another language
    return true;
  });
  const near = (l: string) => (tagOf(l).region === want.region ? 2 : l.toLowerCase().replace('_', '-') === (DEFAULT_REGION[lang] ?? '').toLowerCase() ? 1 : 0);
  const seen = new Map<string, number>();
  const count = (n: string) => fits.filter((v) => v.name === n).length;
  return fits
    .map((v) => ({ id: v.voiceURI, name: v.name.trim(), lang: v.lang, local: v.localService, quality: score(v.name, v.localService), near: near(v.lang), many: count(v.name) > 1 }))
    .sort((a, b) => Math.floor(b.quality / 20) - Math.floor(a.quality / 20) || b.near - a.near || b.quality - a.quality || a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
    .map(({ near: _, many, ...v }) => {
      // Android gives every voice of an accent the same name, so number them
      if (!many) return v;
      const n = (seen.get(v.name) ?? 0) + 1;
      seen.set(v.name, n);
      return { ...v, name: `${v.name} ${n}` };
    });
}

/**
 * The voice to use when the person hasn't chosen one. A clearly better voice wins. Otherwise null, which leaves it to the device:
 * it then uses the voice picked in its own settings, in the accent asked for.
 */
export function autoVoice(voices: Voice[]): Voice | null {
  return voices[0]?.quality >= 8 ? voices[0] : null;
}

/** The Geneva Bible prints "loue", "vnto" and "Iesus". Said as spelled, a voice gets them wrong. */
export function modernLetters(t: string) {
  return t
    .replace(/\bv(?=[^aeiouy\W])/g, 'u').replace(/\bV(?=[^aeiouy\W])/g, 'U')
    .replace(/(?<=[aeiouy])u(?=[aeiy])/gi, 'v').replace(/\b(ser|sil|sal|cal|twel|wol|star|har|car|deliu?|euer)u(?=[aeiy])/gi, '$1v')
    .replace(/\bI(?=[aeou])/g, 'J').replace(/\bi(?=[aou])/g, 'j').replace(/\b([Rr])eioy/g, '$1ejoy').replace(/\b([Ss])ubiect/g, '$1ubject');
}

/** Text tuned for the ear. */
export function speakable(t: string, old = false) {
  let s = t.replace(/_/g, '');
  if (old) s = modernLetters(s);
  return s
    // LORD, I AM: capitals can be spelled out letter by letter
    .replace(/\p{Lu}{2,}/gu, (w) => (w === 'AM' ? 'am' : w[0] + w.slice(1).toLowerCase()))
    // a new line of poetry is a short pause, unless the line already ends with one
    .replace(/([\p{L}\p{N}])\s*\n/gu, '$1, ').replace(/\n/g, ' ')
    .replace(/\s*—\s*/g, (_, i, all) => (/[\p{L}\p{N}]/u.test(all[i - 1] ?? '') ? ', ' : ' '))
    .replace(/[[\]*]/g, '').replace(/\s+/g, ' ').trim();
}

/** Some browsers go silent about fifteen seconds into a long sentence, so long verses are read in pieces, cut where a reader would breathe. */
export function breaths(t: string, max = 180): string[] {
  const out: string[] = [];
  let rest = t;
  while (rest.length > max) {
    const head = rest.slice(0, max);
    const cut = Math.max(...['. ', '; ', ': ', '? ', '! ', '。', '；', '！', '？', '؛ ', '। '].map((x) => (head.lastIndexOf(x) > 50 ? head.lastIndexOf(x) + x.length : 0)))
      || Math.max(...[', ', '，', '、', '، '].map((x) => (head.lastIndexOf(x) > 40 ? head.lastIndexOf(x) + x.length : 0)))
      || head.lastIndexOf(' ') + 1 || max;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut);
  }
  if (rest.trim()) out.push(rest.trim());
  return out;
}
