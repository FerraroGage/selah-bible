import { parseRef, versesIn, formatRef, type Span } from './ref.ts';

export interface BookInfo { id: string; name: string; abbr: string; t: 'OT' | 'NT' | 'DC'; group: string }
export interface TranslationInfo {
  id: string; name: string; year: number; lang: string; style: string; note: string; catholic?: boolean;
  verses: number; sha: string;
  /** Which entry of Index.grids lists its books and how many verses each chapter has. */
  grid: string;
  /** Set when it isn't in the public domain. */
  license?: string; credit?: string; source?: string;
  /** Set when it isn't a whole Bible, e.g. "Old Testament only". */
  partial?: string;
  /** Books it numbers its own way, such as the Psalms in Bibles that follow the Latin. */
  ownNumbers?: string[];
  /** Times read or downloaded on eBible.org in a year; what the English list is sorted by. */
  reads?: number;
}
export interface BookData { c: string[][]; f: string[]; h?: Record<string, string> }
export type TranslationData = Record<string, BookData>;
export interface Language { name: string; own?: string; dir?: 'rtl' }
export interface Index { generated: string; languages: Record<string, Language>; books: BookInfo[]; grids: Record<string, { id: string; ch: number[] }[]>; translations: TranslationInfo[] }

const BASE = import.meta.env.BASE_URL + 'data/';
let indexPromise: Promise<Index> | null = null;
const cache = new Map<string, Promise<TranslationData>>();
export let INDEX: Index | null = null;

export function loadIndex(): Promise<Index> {
  indexPromise ??= fetch(BASE + 'index.json').then((r) => r.json()).then((i: Index) => (INDEX = i));
  return indexPromise;
}

export function loadTranslation(id: string): Promise<TranslationData> {
  let p = cache.get(id);
  if (!p) {
    p = fetch(BASE + id + '.json').then((r) => {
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
export const booksOf = (tr: string) => INDEX!.grids[trInfo(tr).grid].map((b) => ({ ...bookById(b.id), chapters: b.ch.length }));
export const langOf = (tr: string) => INDEX!.languages[trInfo(tr).lang];
/** Tells the browser which language and direction a translation is in, so it picks the right letters, hyphens and side. */
export const langAttrs = (tr: string) => ({ lang: trInfo(tr).lang, dir: langOf(tr).dir ?? ('ltr' as const) });
/** The translation to use when `tr` doesn't have a passage or numbers it differently: one in the same language if there is one. */
export const standIn = (tr: string) => {
  const t = trInfo(tr);
  return t.lang === 'en' ? 'BSB' : INDEX!.translations.find((x) => x.lang === t.lang && x.id !== tr && !x.ownNumbers && !x.partial)?.id ?? 'BSB';
};
export const prettyRef = (ref: string) => formatRef(ref, bookName);
export const verseKey = (b: string, c: number, v: number) => `${b}.${c}.${v}`;

export interface PassageVerse { b: string; c: number; v: number; text: string; flag: string }
export interface Passage { tr: string; verses: PassageVerse[]; fallbackFrom?: string }

function spanFits(data: TranslationData, sp: Span) {
  const bk = data[sp.b];
  if (!bk) return false;
  const len = (c: number) => bk.c[c - 1]?.length ?? 0;
  return sp.c2 <= bk.c.length && sp.v1 <= len(sp.c1) && (sp.v2 === 999 || sp.v2 <= len(sp.c2));
}

/** Loads a passage. If the translation lacks it or numbers it differently (Douay-Rheims Psalms, for one), another stands in. */
export async function getPassage(ref: string, tr: string): Promise<Passage> {
  const spans = parseRef(ref);
  let data = await loadTranslation(tr);
  let used = tr, fallbackFrom: string | undefined;
  const own = trInfo(tr).ownNumbers ?? [];
  if (spans.some((s) => own.includes(s.b)) || !spans.every((s) => spanFits(data, s))) {
    fallbackFrom = tr; used = standIn(tr);
    data = await loadTranslation(used);
  }
  const verses: PassageVerse[] = [];
  for (const sp of spans) {
    const bk = data[sp.b];
    for (const [c, v] of versesIn(sp, (c) => bk.c[c - 1]?.length ?? 0)) {
      const text = bk.c[c - 1][v - 1];
      if (text) verses.push({ b: sp.b, c, v, text, flag: bk.f[c - 1]?.[v - 1] ?? '-' });
    }
  }
  return { tr: used, verses, fallbackFrom: fallbackFrom !== used ? fallbackFrom : undefined };
}

/** Explains why a passage came from another translation. */
export function fallbackNote(from: string, used: string, ref: string) {
  const has = booksOf(from).some((b) => b.id === parseRef(ref)[0].b);
  return has ? `The ${trInfo(from).name} numbers this passage differently, so it’s shown here in the ${trInfo(used).name}.`
    : `The ${trInfo(from).name} doesn’t have ${bookName(parseRef(ref)[0].b)}, so it’s shown here in the ${trInfo(used).name}.`;
}

/** Plain text for copying, sharing and speech. Removes italic markers. */
export const plain = (t: string) => t.replace(/_/g, '').replace(/\n/g, ' ');

export function dayOfYear(d = new Date()) {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d.getTime() - start.getTime() + (start.getTimezoneOffset() - d.getTimezoneOffset()) * 60000) / 86400000);
}
export const todayISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
