import { parseRef, formatRef, type Span } from './ref.ts';

export interface BookInfo { id: string; name: string; abbr: string; t: 'OT' | 'NT' | 'DC'; group: string }
export interface TranslationInfo {
  id: string; name: string; year: number; lang: string; style: string; note: string; catholic?: boolean;
  /** Has more of the books that Orthodox Bibles include. */
  more?: boolean;
  /** Who it suits: what the buttons above the list filter by. */
  kinds?: Kind[];
  verses: number; sha: string;
  /** Which entry of Index.grids lists its books and how many verses each chapter has. */
  grid: string;
  /** Set when it isn't in the public domain. */
  license?: string; credit?: string; source?: string;
  /** Set when it isn't a whole Bible, e.g. "Old Testament only". */
  partial?: string;
  /** What it numbers its own way: whole books, such as the Psalms in Bibles that follow the Latin, or single chapters ("GEN 31"). */
  ownNumbers?: string[];
  /** Times read or downloaded on eBible.org in a year; what the English list is sorted by. */
  reads?: number;
  /** Left out of the phone app to keep it small: it comes from the website the first time it is opened, and stays on the phone. */
  away?: boolean;
}
export type Kind = 'catholic' | 'orthodox' | 'jewish' | 'easy' | 'literal' | 'first';
export interface BookData {
  c: string[][]; f: string[]; h?: Record<string, string>;
  /** Verses printed together: "3:16": 18 means that 3:16 holds verses 16 to 18. */
  j?: Record<string, number>;
}
export type TranslationData = Record<string, BookData>;
export interface Language { name: string; own?: string; dir?: 'rtl'; /** Nobody grows up speaking it any more. */ old?: boolean }
export interface Index { generated: string; languages: Record<string, Language>; books: BookInfo[]; grids: Record<string, { id: string; ch: number[] }[]>; translations: TranslationInfo[] }

const BASE = import.meta.env.BASE_URL + 'data/';
const SITE = (import.meta.env.VITE_DATA_BASE as string | undefined) || 'https://ferrarogage.github.io/selah-bible/data/';
/** Where a translation is, or will be once it has been downloaded. */
export const addressOf = (id: string) => new URL((INDEX?.translations.find((t) => t.id === id)?.away ? SITE : BASE) + id + '.json', location.href.split('#')[0]).href;
let indexPromise: Promise<Index> | null = null;
const cache = new Map<string, Promise<TranslationData>>();
export let INDEX: Index | null = null;

export function loadIndex(): Promise<Index> {
  indexPromise ??= fetch(BASE + 'index.json').then((r) => r.json()).then((i: Index) => (INDEX = i));
  return indexPromise;
}

/** The website's service worker keeps what it fetches. The phone app has none, so there the file is kept here. */
async function read(id: string): Promise<Response> {
  await loadIndex();
  const url = `${addressOf(id)}${trInfo(id)?.away ? `?v=${trInfo(id).sha}` : ''}`; // a corrected text has another address
  if (!trInfo(id)?.away || !('caches' in window)) return fetch(url);
  const kept = await caches.open('bibles');
  const had = await kept.match(url);
  if (had) return had;
  const got = await fetch(url);
  if (got.ok) await kept.put(url, got.clone()).catch(() => {}); // no room: it can still be read now
  return got;
}

export function loadTranslation(id: string): Promise<TranslationData> {
  let p = cache.get(id);
  if (!p) {
    p = read(id).then((r) => {
      if (!r.ok) throw new Error(`Could not load ${id}`);
      return r.json();
    });
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return p;
}
export const isLoaded = (id: string) => cache.has(id);

export const bookById = (id: string) => INDEX!.books.find((b) => b.id === id)!;
export const bookName = (id: string) => INDEX?.books.find((b) => b.id === id)?.name ?? id;
export const trInfo = (id: string) => INDEX!.translations.find((t) => t.id === id)!;
export const booksOf = (tr: string) => INDEX!.grids[trInfo(tr).grid].map((b) => ({ ...bookById(b.id), chapters: b.ch.length, /** The chapters it has: the Greek additions to Esther start at 10. */ nums: b.ch.flatMap((n, i) => (n ? [i + 1] : [])) }));
export const langOf = (tr: string) => INDEX!.languages[trInfo(tr).lang];
/** Tells the browser which language and direction a translation is in, so it picks the right letters, hyphens and side. */
export const langAttrs = (tr: string) => ({ lang: trInfo(tr).lang, dir: langOf(tr).dir ?? ('ltr' as const) });
/** The translation to use when `tr` doesn't have a passage or numbers it differently: one in the same language if there is one. */
export const standIn = (tr: string, book?: string) => {
  const t = trInfo(tr), all = INDEX!.translations;
  const has = (x: TranslationInfo) => !book || INDEX!.grids[x.grid].some((b) => b.id === book);
  const near = t.lang === 'en' ? undefined : all.find((x) => x.lang === t.lang && x.id !== tr && !x.ownNumbers && !x.partial && has(x));
  // the BSB lacks the books that only Catholic and Orthodox Bibles have
  return (near ?? all.find((x) => x.id === 'BSB' && x.id !== tr && has(x)) ?? all.find((x) => x.lang === 'en' && x.id !== tr && !x.partial && has(x)) ?? all.find((x) => x.id !== tr && has(x)) ?? trInfo('BSB')).id;
};
export const prettyRef = (ref: string) => formatRef(ref, bookName);
export const verseKey = (b: string, c: number, v: number) => `${b}.${c}.${v}`;

export interface PassageVerse {
  b: string; c: number; v: number; text: string; flag: string;
  /** The last of the verses it holds, where a Bible prints several as one. */
  to?: number;
}
export const verseLabel = (v: PassageVerse) => (v.to ? `${v.v}–${v.to}` : String(v.v));
/** A chapter's verses. Those a Bible leaves out, or prints with an earlier one, have none of their own. */
export const chapterVerses = (bk: BookData | undefined, b: string, c: number): PassageVerse[] =>
  (bk?.c[c - 1] ?? []).map((text, i) => ({ b, c, v: i + 1, text, flag: bk!.f[c - 1]?.[i] ?? '-', to: bk!.j?.[`${c}:${i + 1}`] })).filter((v) => v.text);
export interface Passage { tr: string; verses: PassageVerse[]; fallbackFrom?: string }

function spanFits(data: TranslationData, sp: Span) {
  const bk = data[sp.b];
  if (!bk) return false;
  const len = (c: number) => bk.c[c - 1]?.length ?? 0;
  return sp.c2 <= bk.c.length && sp.v1 <= len(sp.c1) && (sp.v2 === 999 || sp.v2 <= len(sp.c2));
}

/** Whether a translation numbers any of a passage its own way. */
const ownWay = (tr: string, s: Span) => !!trInfo(tr).ownNumbers?.some((x) => { const [b, c] = x.split(' '); return b === s.b && (!c || (+c >= s.c1 && +c <= s.c2)); });

/** Loads a passage. If the translation lacks it or numbers it differently (Douay-Rheims Psalms, for one), another stands in. */
export async function getPassage(ref: string, tr: string, exact = false): Promise<Passage> {
  const spans = parseRef(ref);
  let data = await loadTranslation(tr);
  let used = tr, fallbackFrom: string | undefined;
  if (spans.some((s) => ownWay(tr, s)) || !spans.every((s) => spanFits(data, s))) {
    fallbackFrom = tr; used = standIn(tr, spans[0].b);
    data = await loadTranslation(used);
  }
  const pick = () => spans.flatMap((sp) => {
    const bk = data[sp.b], out: PassageVerse[] = [];
    for (let c = sp.c1; c <= Math.min(sp.c2, bk?.c.length ?? 0); c++) for (const v of chapterVerses(bk, sp.b, c)) {
      if ((c > sp.c1 || (v.to ?? v.v) >= sp.v1) && (c < sp.c2 || v.v <= sp.v2)) out.push(v);
    }
    return out;
  });
  let verses = pick();
  // a verse this Bible leaves out
  if (!verses.length && !fallbackFrom && !exact) { fallbackFrom = tr; used = standIn(tr, spans[0].b); data = await loadTranslation(used); verses = pick(); }
  return { tr: used, verses, fallbackFrom: fallbackFrom !== used ? fallbackFrom : undefined };
}

/** Explains why a passage came from another translation. */
export function fallbackNote(from: string, used: string, ref: string) {
  const { b } = parseRef(ref)[0], info = trInfo(from), shown = `so it’s shown here in the ${trInfo(used).name}.`;
  if (!booksOf(from).some((x) => x.id === b)) return `The ${info.name} doesn’t have ${bookName(b)}, ${shown}`;
  return parseRef(ref).some((s) => ownWay(from, s)) ? `The ${info.name} numbers this passage differently, ${shown}` : `The ${info.name} leaves this out, ${shown}`;
}

/** Plain text for copying, sharing and speech. Removes italic markers. */
export const plain = (t: string) => t.replace(/_/g, '').replace(/\n/g, ' ');

export function dayOfYear(d = new Date()) {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d.getTime() - start.getTime() + (start.getTimezoneOffset() - d.getTimezoneOffset()) * 60000) / 86400000);
}
export const todayISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
