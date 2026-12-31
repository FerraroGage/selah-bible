// Converts public-domain source texts into the compact per-book JSON the app reads.
// Usage: node scripts/build-data.mjs <folder that scripts/fetch-sources.sh filled>
// Output: public/data/<TR>.json and public/data/index.json
//
// <TR>.json = { [BOOK]: book }, book shape: { c: string[][], f: string[], h?: {[chapter]: heading} }
//   c[chapter][verse] = verse text; poetry lines inside a verse are separated by "\n".
//   j = verses printed together: "3:16": 18 means that 3:16 holds verses 16 to 18.
//   f[chapter] = one layout flag per verse: "p" new paragraph, "s" new stanza, "q" poetry line, "-" running text.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { BOOKS, LANGUAGES, TRANSLATIONS } from './canon.mjs';
import { loadNew, tools } from './new-translations.mjs';
import { loadMore } from './more-translations.mjs';
import { polish } from './polish.mjs';
import { onGrid } from './sources.mjs';

const SRC = process.argv[2];
if (!SRC) throw new Error('usage: build-data.mjs <sources folder>');
const SM_DIR = path.join(SRC, 'bible_databases/formats/json'), WEB_DIR = path.join(SRC, 'world-english-bible/json');
const OUT = path.resolve(process.env.OUT ?? 'public/data');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const tidy = (s) => s.replace(/\s+/g, ' ').replace(/\s+([,.;:!?’”])/g, '$1').trim();

// ---------- World English Bible: text + layout ----------
function loadWEB() {
  const books = {};
  for (const b of BOOKS) {
    if (!b.web) continue;
    const ev = JSON.parse(fs.readFileSync(path.join(WEB_DIR, `${b.web}.json`), 'utf8'));
    const chapters = []; // chapters[c] = Map verse -> {lines: [], flag}
    const headings = {};
    let pendingFlag = 'p';
    let pendingHeading = null;
    let inStanza = false;
    let lastKey = null;
    for (const e of ev) {
      if (e.type === 'paragraph start') { pendingFlag = 'p'; inStanza = false; continue; }
      if (e.type === 'stanza start') { pendingFlag = 's'; inStanza = true; continue; }
      if (e.type === 'stanza end' || e.type === 'paragraph end') continue;
      if (e.type === 'header') { pendingHeading = tidy(e.value); continue; }
      if (e.type === 'line break' || e.type === 'break') { if (lastKey) lastKey.newLine = true; continue; }
      if (e.type !== 'paragraph text' && e.type !== 'line text') continue;
      const c = e.chapterNumber, v = e.verseNumber;
      chapters[c] ??= new Map();
      if (pendingHeading) { headings[c] = pendingHeading; pendingHeading = null; }
      let rec = chapters[c].get(v);
      const poetic = e.type === 'line text';
      if (!rec) {
        rec = { parts: [''], flag: pendingFlag || (poetic || inStanza ? 'q' : '-'), newLine: false };
        if (rec.flag === '-' && poetic) rec.flag = 'q';
        chapters[c].set(v, rec);
        pendingFlag = null;
      } else if (pendingFlag && poetic) {
        // a stanza break inside a verse: keep as a line break
        pendingFlag = null;
        rec.newLine = true;
      }
      if (rec.newLine && poetic) { rec.parts.push(''); rec.newLine = false; }
      rec.parts[rec.parts.length - 1] += ' ' + e.value;
      rec.poetic ||= poetic;
      lastKey = rec;
    }
    const c = [], f = [];
    for (let ci = 1; ci < chapters.length; ci++) {
      const m = chapters[ci];
      if (!m) throw new Error(`WEB ${b.id} missing chapter ${ci}`);
      const max = Math.max(...m.keys());
      const vs = [], fl = [];
      for (let vi = 1; vi <= max; vi++) {
        const r = m.get(vi);
        if (!r) { vs.push(''); fl.push('-'); continue; } // verse omitted in this text (e.g. footnoted)
        vs.push(r.parts.map(tidy).filter(Boolean).join('\n'));
        let flag = r.flag;
        if (flag === 'p' && r.poetic) flag = 's';
        fl.push(flag);
      }
      c.push(vs); f.push(fl.join(''));
    }
    books[b.id] = { c, f, h: Object.keys(headings).length ? Object.fromEntries(Object.entries(headings).map(([k, v]) => [k - 1, v])) : undefined };
  }
  return books;
}

// ---------- scrollmapper sources ----------
const CLEAN = {
  kjv: (s) => s.replace(/[[\]]/g, ''),
  asv: (s) => s.replace(/\[Selah\]?/g, 'Selah.').replace(/\[/g, '').replace(/\]/g, '').replace(/Selah\.\./g, 'Selah.'),
  bbe: (s) => s.replace(/\s*\*{3}\s*/g, ' … ').replace(/^\s*…\s*$/, '…').trim(),
  plain: (s) => s.replace(/[[\]]/g, ''),
  // supplied words in brackets become _underscored_ -> rendered in italics by the app
  italics: (s) => s.replace(/\[([^\]]*)\]/g, '_$1_').replace(/[[\]]/g, ''),
  drc: (s) => s.replace(/_\s*$/, ''), // one verse ends with a stray mark
  // Rotherham: [="..."] explains a name, [[...]] marks doubtful passages, [****] is a section break, [word] is supplied
  rotherham: (s) => s.replace(/\]\]\s*OTHERWISE\..*$/s, '').replace(/\[\*+\]|\[\[|\]\]/g, '')
    .replace(/\s*\[(?:"=|=")([^\]]*?)"?\]\s*/g, (_, g) => ` (“${g.replace(/" "/g, '” “')}”) `).replace(/\) (?=[,.;:!?—])/g, ')')
    .replace(/\[([^\]]*)\]/g, '_$1_').replace(/[[\]]/g, ''),
  // one verse of the CPDV carries the translator's footnote at its end
  cpdv: (s) => s.replace(/ The expression “first Sabbath” refers to Easter Sunday.*$/s, ''),
};

function loadSM(tr) {
  const d = JSON.parse(fs.readFileSync(path.join(SM_DIR, `${tr.file}.json`), 'utf8'));
  const byName = new Map(d.books.map((b) => [b.name, b]));
  const out = {};
  for (const b of BOOKS) {
    const src = byName.get(b.src);
    if (!src) continue;
    const clean = CLEAN[tr.cleanup] || ((s) => s);
    out[b.id] = {
      c: src.chapters.map((ch) => {
        const vs = [];
        for (const v of ch.verses) vs[v.verse - 1] = tidy(clean(v.text || ''));
        for (let i = 0; i < vs.length; i++) vs[i] ??= '';
        return vs;
      }),
    };
  }
  return out;
}

// ---------- our own readers ----------
/** Turns { book: { chapter: { verse: text } } } into the arrays the app reads: the KJV's books on its verse grid, the others and the ones in `ownNumbers` as they come. */
function lay(text, tr, note) {
  const own = new Set(tr.ownNumbers === 'all' ? BOOKS.map((b) => b.id) : [...DC, ...(tr.ownNumbers ?? [])]);
  const out = {};
  const asItComes = (t) => Array.from({ length: Math.max(...Object.keys(t).map(Number)) }, (_, c) => {
    const ch = t[c + 1] ?? {}, n = Math.max(0, ...Object.entries(ch).map(([v, x]) => +v + +(x.match(/^\u0004(\d+)/)?.[1] ?? 0)));
    if (!Object.values(ch).some(Boolean)) return []; // the Greek additions to Esther start at chapter 10
    return Array.from({ length: n }, (_, v) => `${v === 0 && ch[0] ? `${ch[0]} ` : ''}${ch[v + 1] ?? ''}`.trim());
  });
  const laid = onGrid(Object.fromEntries(Object.entries(text).filter(([b]) => !own.has(b))), kjvGrid, note);
  for (const b of Object.keys(text)) if (own.has(b)) laid[b] = asItComes(text[b]);
  for (const b in laid) {
    const j = {};
    const c = laid[b].map((vs, ci) => vs.map((v, vi) => {
      const more = +(v.match(/^\u0004(\d+)\u0004/)?.[1] ?? 0);
      let last = vi;
      while (last < vi + more && last + 1 < vs.length && !vs[last + 1]) last++;
      if (last > vi && v.replace(/\u0004\d+\u0004/g, '').trim()) j[`${ci + 1}:${vi + 1}`] = last + 1;
      return v.replace(/\u0004\d+\u0004/g, '').split('\n').map(tidy).filter(Boolean).join('\n');
    }));
    out[b] = { c, j };
  }
  return out;
}
/** Whether verse index `i` is printed together with an earlier verse. */
const covers = (bk, ci, i) => Object.entries(bk.j ?? {}).some(([at, last]) => { const [c, v] = at.split(':').map(Number); return c === ci + 1 && v <= i && last >= i + 1; });

// ---------- build ----------
const web = loadWEB();
// Every translation added since 0.3.0 is laid out on the KJV's verse grid, so the same reference finds the same verse in all of them.
const kjvGrid = Object.fromEntries(Object.entries(loadSM(TRANSLATIONS.find((t) => t.id === 'KJV'))).map(([b, bk]) => [b, bk.c.map((vs) => vs.length)]));
const kjvLengths = Object.fromEntries(Object.entries(loadSM(TRANSLATIONS.find((t) => t.id === 'KJV'))).map(([b, bk]) => [b, bk.c.map((vs) => vs.map((v) => v.length))]));
const readers = { ...loadNew(SRC, kjvGrid), ...loadMore(SRC, tools(SRC, kjvGrid, kjvLengths)) };
const DC = new Set(BOOKS.filter((b) => b.t === 'DC').map((b) => b.id));
const index = { generated: new Date().toISOString().slice(0, 10), languages: LANGUAGES, books: [], grids: {}, translations: [] };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const bookMeta = new Map();

const only = process.argv.slice(3); // for a quick try: just these
for (const tr of only.length ? TRANSLATIONS.filter((t) => only.includes(t.id)) : TRANSLATIONS) {
  const notes = [];
  const ours = tr.file === 'new' || tr.file === 'more';
  const books = tr.file === 'WEB' ? web : ours ? lay(polish(tr.id, readers[tr.id]()), tr, (m) => notes.push(m)) : loadSM(tr);
  // A Bible that keeps its own numbers throughout: list where they really differ from the KJV's, as "PSA" for a whole book or "GEN 31" for a chapter.
  const ownNumbers = tr.ownNumbers !== 'all' ? tr.ownNumbers : Object.keys(books).filter((b) => kjvGrid[b]).flatMap((b) => {
    const off = kjvGrid[b].flatMap((n, i) => (books[b].c[i]?.length === n ? [] : [i + 1]));
    return b === 'PSA' || books[b].c.length !== kjvGrid[b].length || off.length > kjvGrid[b].length / 4 ? [b] : off.map((c) => `${b} ${c}`);
  });
  const own = (b, c) => !!ownNumbers?.some((x) => x === b || x === `${b} ${c}`);
  let verses = 0, empty = 0;
  const list = [];
  const all = {};
  for (const b of BOOKS) {
    const bk = books[b.id];
    if (!bk) continue;
    if (!tr.catholic && !tr.more && b.t === 'DC') continue;
    // Layout: borrow paragraph/poetry flags from the WEB where the verse grid matches.
    if (!bk.f) {
      bk.f = bk.c.map((vs, ci) => {
        const wf = (tr.borrowLayout || (ours && !own(b.id, ci + 1))) && web[b.id]?.f[ci];
        return vs.map((_, vi) => (wf && wf[vi] ? wf[vi] : vi === 0 ? 'p' : '-')).join('');
      });
    }
    for (const vs of bk.c) vs.forEach((v, i) => { verses++; if (!v && !(i && covers(bk, bk.c.indexOf(vs), i))) empty++; });
    list.push({ id: b.id, ch: bk.c.map((vs) => vs.length) });
    all[b.id] = { c: bk.c, f: bk.f, ...(bk.h ? { h: bk.h } : {}), ...(bk.j && Object.keys(bk.j).length ? { j: bk.j } : {}) };
    if (!bookMeta.has(b.id)) bookMeta.set(b.id, b);
  }
  // One file per translation: the reader, search and offline cache all use it.
  const allJson = JSON.stringify(all);
  fs.writeFileSync(path.join(OUT, `${tr.id}.json`), allJson);
  const sha = crypto.createHash('sha256').update(allJson).digest('hex').slice(0, 16);
  // Most translations divide the books the same way, so each different division is stored once.
  const grid = Object.keys(index.grids).find((g) => same(index.grids[g], list)) ?? tr.id;
  index.grids[grid] ??= list;
  index.translations.push({ ...tr, file: undefined, cleanup: undefined, borrowLayout: undefined, ownNumbers, verses, grid, sha });
  console.log(`${tr.id.padEnd(7)} books=${list.length} verses=${verses} empty=${empty} grid=${grid}${notes.length ? `  ${notes.slice(0, 40).join('; ')}` : ''}`);
  const protestantBooks = list.filter((x) => bookMeta.get(x.id).t !== 'DC').length;
  const expected = tr.partial ? (tr.partial.startsWith('New') ? 27 : tr.more ? 37 : 39) : 66;
  if (protestantBooks !== expected) throw new Error(`${tr.id}: expected ${expected} protestant-canon books, got ${protestantBooks}`);
  if (!tr.catholic && !tr.more && !tr.partial && (verses < 31000 || verses > 31110)) throw new Error(`${tr.id}: suspicious verse count ${verses}`);
}
index.books = BOOKS.filter((b) => bookMeta.has(b.id)).map(({ id, name, abbr, t, group }) => ({ id, name, abbr, t, group }));
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index));
console.log('wrote', OUT);
