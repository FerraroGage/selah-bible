// Verifies every reference in the curated content against every shipped translation,
// and that quoted phrases in story summaries really occur in at least one translation.
// Run: node scripts/check-content.ts
import fs from 'node:fs';
import { STORIES } from '../src/content/stories.ts';
import { TRAITS } from '../src/content/traits.ts';
import { VOTD } from '../src/content/votd.ts';
import { parseRef, versesIn } from '../src/lib/ref.ts';

type Book = { c: string[][]; f: string[]; j?: Record<string, number> };
/** Whether a verse is there, on its own or printed with an earlier one. */
const has = (bk: Book, c: number, v: number) => !!bk.c[c - 1][v - 1] || Object.entries(bk.j ?? {}).some(([at, last]) => { const [jc, jv] = at.split(':').map(Number); return jc === c && jv < v && last >= v; });
// Passages a Bible leaves out on purpose, with a note in its printed edition. The app shows them from another.
const LEFT_OUT: Record<string, string[]> = { PDDPT: ['JHN 8:1-11'] };
const index = JSON.parse(fs.readFileSync('public/data/index.json', 'utf8'));
const data: Record<string, Record<string, Book>> = {};
for (const t of index.translations) data[t.id] = JSON.parse(fs.readFileSync(`public/data/${t.id}.json`, 'utf8'));

let errors = 0, warnings = 0;
const err = (m: string) => { errors++; console.log('ERROR', m); };
const warn = (m: string) => { warnings++; console.log('warn ', m); };

function check(label: string, ref: string, strict: string[]) {
  let spans;
  try { spans = parseRef(ref); } catch (e) { return err(`${label}: ${(e as Error).message}`); }
  for (const tr of Object.keys(data)) {
    for (const sp of spans) {
      if (OWN[tr].some((x) => { const [b, c] = x.split(' '); return b === sp.b && (!c || (+c >= sp.c1 && +c <= sp.c2)); })) continue;
      const bk = data[tr][sp.b];
      if (!bk) { if (strict.includes(tr)) err(`${label}: ${tr} has no book ${sp.b}`); continue; }
      const len = (c: number) => bk.c[c - 1]?.length ?? 0;
      const ok = sp.c2 <= bk.c.length && sp.v1 <= len(sp.c1) && (sp.v2 === 999 || sp.v2 <= len(sp.c2));
      if (!ok) { (strict.includes(tr) ? err : warn)(`${label}: ${ref} out of range in ${tr}`); continue; }
      const n = [...versesIn(sp, len)].filter(([c, v]) => has(bk, c, v)).length;
      if (!n && !LEFT_OUT[tr]?.includes(ref)) (strict.includes(tr) ? err : warn)(`${label}: ${ref} is empty in ${tr}`);
    }
  }
}

// The app shows another translation when one numbers a book its own way or doesn't have it. Everywhere else a reference has to work.
const STRICT: string[] = index.translations.filter((t: { ownNumbers?: string[]; partial?: string }) => !t.ownNumbers && !t.partial).map((t: { id: string }) => t.id);
const OWN: Record<string, string[]> = Object.fromEntries(index.translations.map((t: { id: string; ownNumbers?: string[] }) => [t.id, t.ownNumbers ?? []]));
const ids = new Set<string>();
for (const s of STORIES) {
  if (ids.has(s.id)) err(`duplicate story id ${s.id}`);
  ids.add(s.id);
  check(`story ${s.id}`, s.ref, STRICT);
}
// Each trait moment must sit inside the story it links to.
for (const t of TRAITS) for (const m of t.moments) {
  check(`trait ${t.id}`, m.verse, STRICT);
  const story = STORIES.find((s) => s.id === m.story);
  if (!story) { err(`trait ${t.id}: no story ${m.story}`); continue; }
  const keys = (ref: string) => parseRef(ref).flatMap((sp) => [...versesIn(sp, (c) => data.BSB[sp.b].c[c - 1].length)].map(([c, v]) => `${sp.b}.${c}.${v}`));
  const inside = new Set(keys(story.ref));
  if (!keys(m.verse).every((k) => inside.has(k))) err(`trait ${t.id}: ${m.verse} is outside ${m.story} (${story.ref})`);
}
const seen = new Set<string>();
for (const v of VOTD) { if (seen.has(v)) warn(`VOTD duplicate ${v}`); seen.add(v); check('votd', v, STRICT); }

// Quoted phrases in summaries should be real Scripture wording, not paraphrase dressed as a quote.
const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim();
const corpus = ['BSB', 'WEB', 'KJV', 'ASV', 'NHEB'].map((t) =>
  Object.fromEntries(Object.entries(data[t]).map(([b, bk]) => [b, norm(bk.c.flat().join(' '))])));
for (const s of STORIES) {
  for (const q of s.summary.match(/“([^”]+)”/g) ?? []) {
    const phrase = norm(q.slice(1, -1).split('…')[0]);
    const books = new Set(parseRef(s.ref).map((sp) => sp.b));
    const hit = corpus.some((c) => [...books].some((b) => c[b]?.includes(phrase)));
    if (!hit) warn(`story ${s.id}: quote not found verbatim: ${q}`);
  }
}

// ---------- the texts themselves ----------
// What a digital copy can leave behind: formatting codes, note marks, broken letters. tests/units.ts checks that each one can be searched.
const STRAY = /[\ufffd\0-\x08\x7f-\x9f<>{}\\|#$¶]|\]\]|\[\[|undefined/;
const FINE: Record<string, RegExp> = { T4T: /#\d|\$/ };
for (const t of index.translations) {
  const grid = index.grids[t.grid] as { id: string; ch: number[] }[];
  let verses = 0, words = 0;
  const texts = new Map<string, string>();
  if (grid.map((b) => b.id).join() !== Object.keys(data[t.id]).join()) err(`${t.id}: its list of books doesn’t match its text`);
  for (const [b, bk] of Object.entries(data[t.id])) {
    if (grid.find((x) => x.id === b)?.ch.join() !== bk.c.map((c) => c.length).join()) err(`${t.id}: ${b} doesn’t match its list of verses`);
    for (const [at, last] of Object.entries(bk.j ?? {})) {
      const [c, v] = at.split(':').map(Number);
      if (!bk.c[c - 1]?.[v - 1] || last > bk.c[c - 1].length || bk.c[c - 1].slice(v, last).some(Boolean)) err(`${t.id}: ${b} ${at} can’t hold the verses up to ${last}`);
    }
    bk.c.forEach((vs, c) => {
      if (bk.f[c].length !== vs.length) err(`${t.id}: ${b} ${c + 1} has no layout for some verses`);
      vs.forEach((x, v) => {
        if (!x) return;
        verses++; words += x.length;
        const y = FINE[t.id] ? x.replace(FINE[t.id], '') : x;
        if (STRAY.test(y)) err(`${t.id}: ${b} ${c + 1}:${v + 1} holds a stray mark: ${y.match(STRAY)![0]} in “${y.slice(0, 80)}”`);
        if ((x.match(/_/g) ?? []).length % 2) err(`${t.id}: ${b} ${c + 1}:${v + 1} opens italics and never closes them`);
        if (x.length > 120) { const was = texts.get(x); if (was && !/^(EZR|NEH|PSA|1CH|2CH|2KI|ISA|JER|EZK|EXO|LEV|NUM|DAG|DAN|ESG|BAR|LJE|PS2|1MA|2MA)/.test(b)) warn(`${t.id}: ${b} ${c + 1}:${v + 1} repeats ${was}`); texts.set(x, `${b} ${c + 1}:${v + 1}`); }
      });
    });
  }
  const whole = t.partial ? (t.partial.startsWith('New') ? 7900 : 22900) : 31000;
  let covered = 0;
  for (const bk of Object.values(data[t.id])) for (const [at, last] of Object.entries(bk.j ?? {})) covered += last - +at.split(':')[1];
  if (verses + covered < whole) err(`${t.id}: only ${verses + covered} verses have text`);
  if (words / verses < 25) err(`${t.id}: its verses are too short to be whole (${Math.round(words / verses)} letters each)`);
}
console.log(`\n${index.translations.length} translations. ${STORIES.length} stories, ${TRAITS.length} traits (${TRAITS.reduce((n, t) => n + t.moments.length, 0)} moments), ${VOTD.length} daily verses — ${errors} errors, ${warnings} warnings`);
if (errors) process.exit(1);
