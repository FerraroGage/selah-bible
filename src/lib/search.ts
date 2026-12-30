// Word search that works in every script the translations use. Nothing here touches the page, so scripts can test it too.

const MARKS = /[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u200b-\u200f\u2060\ufeff]/g; // accents, Arabic vowel signs, invisible joiners
const LETTERS: Record<string, string> = { đ: 'd', ł: 'l', ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', ٱ: 'ا', ى: 'ي', ة: 'ه', '’': "'", '‘': "'", ʼ: "'" };

export interface Writing {
  /** Chinese has no spaces, and Arabic joins "and", "the" and "in" to the word, so there a match may start inside a word. */
  inside: boolean;
  /** Early printers used u for v and i for j; Latin editions differ on it too. */
  oldLetters: boolean;
  /** Vietnamese accents change the word, so accents count once someone types them. */
  tones: boolean;
  apostrophe: boolean;
  noSpaces: boolean;
  /** Tagalog printers wrote both "pag-ibig" and "pagibig". */
  hyphens: boolean;
  /** The fewest letters worth searching for. */
  min: number;
}
export function writingOf(id: string, lang: string): Writing {
  const zh = lang.startsWith('zh');
  return {
    inside: zh || lang === 'ar', oldLetters: id === 'GNV' || lang === 'la', tones: lang === 'vi', apostrophe: lang === 'en', noSpaces: zh, hyphens: lang !== 'tl',
    min: zh ? 1 : ['hi', 'ar', 'ru', 'vi'].includes(lang) ? 2 : 3,
  };
}

/** Lower case without accents or vowel signs, so "Senor" finds "Señor" and plain Arabic finds fully vowelled Arabic. */
export function fold(s: string, w?: Writing): string {
  let t = s.normalize('NFC').toLowerCase().replace(/й/g, '\u0001').normalize('NFD').replace(MARKS, '').replace(/\u0001/g, 'й').replace(/[đłßæœøٱىة’‘ʼ]/g, (c) => LETTERS[c]);
  if (w?.oldLetters) t = t.replace(/v/g, 'u').replace(/j/g, 'i').replace(/æ/g, 'ae');
  if (w && !w.hyphens) t = t.replace(/-/g, '');
  return t.normalize('NFC');
}
const lower = (s: string) => s.normalize('NFC').toLowerCase();
const hasTones = (s: string) => fold(s) !== lower(s);
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const squeeze = (s: string, w: Writing) => (w.noSpaces ? s.replace(/\s+/g, '') : s.replace(/\s+/g, ' ').trim());

interface Term { re: RegExp; exact: boolean }
export type Mode = 'all' | 'phrase';

function termsOf(q: string, mode: Mode, w: Writing): Term[] {
  const parts = mode === 'phrase' ? [squeeze(q, w)] : q.trim().split(/\s+/);
  const start = w.inside ? '' : `(?<![\\p{L}\\p{M}\\p{N}${w.apostrophe ? "'" : ''}])`;
  return parts.filter(Boolean).map((p) => {
    const exact = w.tones && hasTones(p);
    return { exact, re: new RegExp((mode === 'phrase' ? '' : start) + escape(exact ? lower(p) : fold(p, w)), 'gu') };
  }).filter((t) => t.re.source !== '(?:)' && t.re.source !== start);
}

/** Tells whether a verse holds the words. Keep one per search: it prepares the words once. */
export function matcher(q: string, mode: Mode, w: Writing): ((text: string) => boolean) | null {
  const terms = termsOf(q, mode, w);
  if (!terms.length) return null;
  return (text) => {
    const t = squeeze(text, w);
    let folded: string | undefined, exact: string | undefined;
    return terms.every((x) => { x.re.lastIndex = 0; return x.re.test(x.exact ? (exact ??= lower(t)) : (folded ??= foldOnce(t, w))); });
  };
}

// Folding a whole Bible takes a moment, so each verse is folded once and remembered while its translation is in use.
let memo = new Map<string, string>(), memoFor = '';
function foldOnce(t: string, w: Writing) {
  const kind = JSON.stringify(w);
  if (memoFor !== kind || memo.size > 40000) { memo = new Map(); memoFor = kind; }
  let f = memo.get(t);
  if (f === undefined) memo.set(t, (f = fold(t, w)));
  return f;
}

/** Splits a verse into plain and matching pieces, for highlighting. */
export function pieces(text: string, q: string, mode: Mode, w: Writing): { text: string; hit: boolean }[] {
  const t = text.normalize('NFC');
  const on = new Uint8Array(t.length);
  for (const x of termsOf(q, mode, w)) {
    // fold letter by letter, remembering where each folded letter came from
    let f = '';
    const from: number[] = [];
    let i = 0;
    for (const ch of t) {
      const y = w.noSpaces && /\s/.test(ch) ? '' : x.exact ? ch.toLowerCase() : fold(ch, w);
      for (let k = 0; k < y.length; k++) from.push(i);
      f += y; i += ch.length;
    }
    from.push(t.length);
    x.re.lastIndex = 0;
    for (let m = x.re.exec(f); m; m = x.re.exec(f)) {
      if (!m[0]) { x.re.lastIndex++; continue; }
      on.fill(1, from[m.index], from[m.index + m[0].length]);
    }
  }
  const out: { text: string; hit: boolean }[] = [];
  for (let i = 0; i < t.length;) {
    let j = i + 1;
    while (j < t.length && on[j] === on[i]) j++;
    out.push({ text: t.slice(i, j), hit: !!on[i] });
    i = j;
  }
  return out;
}
